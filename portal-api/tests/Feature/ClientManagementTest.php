<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/clients')->assertUnauthorized();
    }

    public function test_user_can_create_and_update_a_normalized_client(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/clients', [
            'type' => 'company',
            'name' => '  Acme Inc  ',
            'email' => 'hello@acme.test',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Acme Inc')
            ->assertJsonPath('data.type', 'company');

        $this->postJson('/api/clients', [
            'type' => 'individual',
            'name' => 'Taylor Client',
        ])->assertCreated()->assertJsonPath('data.type', 'individual');

        $client = Client::firstOrFail();
        $this->assertSame('acme inc', $client->name_key);

        $this->putJson('/api/clients/'.$client->id, [
            'name' => '  Acme Group  ',
            'notes' => 'Updated',
        ])->assertOk()->assertJsonPath('data.name', 'Acme Group');

        $this->putJson('/api/clients/'.$client->id, ['notes' => 'PUT update'])
            ->assertOk()->assertJsonPath('data.notes', 'PUT update');
    }

    public function test_active_names_are_unique_per_owner_across_types_and_archived_names_are_reusable(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->for($user)->create(['name' => 'Acme', 'name_key' => 'acme']);

        $this->postJson('/api/clients', [
            'type' => 'individual',
            'name' => ' ACME ',
        ])->assertUnprocessable()->assertJsonValidationErrors('name');

        $this->deleteJson('/api/clients/'.$client->id)->assertNoContent();
        $this->postJson('/api/clients', [
            'type' => 'individual',
            'name' => ' ACME ',
        ])->assertCreated();
    }

    public function test_client_list_supports_search_status_and_stable_pagination(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        Client::factory()->for($user)->create(['name' => 'Beta', 'name_key' => 'beta']);
        $archived = Client::factory()->for($user)->create(['name' => 'Alpha', 'name_key' => 'alpha']);
        $archived->delete();
        Client::factory()->for($user)->create(['name' => 'Gamma', 'name_key' => 'gamma']);

        $this->getJson('/api/clients?per_page=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Beta')
            ->assertJsonPath('meta.per_page', 1);

        $this->getJson('/api/clients?status=archived')
            ->assertOk()->assertJsonPath('data.0.name', 'Alpha');

        $this->getJson('/api/clients?status=all&search=gamma')
            ->assertOk()->assertJsonPath('data.0.name', 'Gamma');
    }

    public function test_client_metadata_is_authenticated_and_does_not_conflict_with_show_route(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/clients/metadata')
            ->assertOk()
            ->assertJsonPath('search.parameter', 'search')
            ->assertJsonPath('page_size.default', 10)
            ->assertJsonPath('columns.0.id', 'name')
            ->assertJsonPath('columns.0.default_visible', true)
            ->assertJsonPath('filters.1.options.0.value', 'all');
    }

    public function test_client_list_allows_only_declared_filters_and_sorts_and_returns_actions(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        Client::factory()->for($user)->create(['name' => 'Zulu', 'name_key' => 'zulu', 'type' => 'company']);
        Client::factory()->for($user)->create(['name' => 'Alpha', 'name_key' => 'alpha', 'type' => 'individual']);

        $this->getJson('/api/clients?filter[type]=company&sort=-name')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Zulu')
            ->assertJsonPath('data.0.permitted_actions.0', 'view');
        $this->getJson('/api/clients?filter[type]=unknown')->assertUnprocessable();
        $this->getJson('/api/clients?filter[unknown]=value')->assertUnprocessable();
        $this->getJson('/api/clients?sort=notes')->assertUnprocessable();
        $this->getJson('/api/clients?filter[type]=all')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_client_search_matches_contact_email(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->for($user)->create();
        $client->contacts()->create(['name' => 'Contact', 'email' => 'unique-contact@example.test']);

        $this->getJson('/api/clients?search=unique-contact@example.test')
            ->assertOk()->assertJsonPath('data.0.id', $client->id);
    }

    public function test_contacts_are_nested_and_archived_clients_disable_contact_crud(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->for($user)->create();

        $contact = $this->postJson('/api/clients/'.$client->id.'/contacts', [
            'name' => '  Jane Doe  ',
            'email' => 'jane@example.test',
        ])->assertCreated()->json('data');
        $secondContact = $this->postJson('/api/clients/'.$client->id.'/contacts', [
            'name' => 'John Smith',
        ])->assertCreated()->json('data');

        $this->getJson('/api/clients/'.$client->id)
            ->assertOk()->assertJsonCount(2, 'data.contacts')
            ->assertJsonPath('data.contacts.0.name', 'Jane Doe')
            ->assertJsonPath('data.contacts.1.id', $secondContact['id']);
        $this->putJson('/api/clients/'.$client->id.'/contacts/'.$contact['id'], [
            'job_title' => 'Director',
        ])->assertOk()->assertJsonPath('data.job_title', 'Director');
        $this->putJson('/api/clients/'.$client->id.'/contacts/'.$contact['id'], [
            'job_title' => 'Senior Director',
        ])->assertOk()->assertJsonPath('data.job_title', 'Senior Director');
        $this->deleteJson('/api/clients/'.$client->id.'/contacts/'.$contact['id'])->assertNoContent();

        $this->postJson('/api/clients/'.$client->id.'/contacts', ['name' => 'John Doe'])->assertCreated();
        $client->delete();
        $this->getJson('/api/clients/'.$client->id.'/contacts')->assertNotFound();
        $this->postJson('/api/clients/'.$client->id.'/contacts', ['name' => 'Archived Contact'])->assertNotFound();
        $this->getJson('/api/clients/'.$client->id)->assertOk()->assertJsonCount(2, 'data.contacts');
    }

    public function test_restore_conflicts_are_validation_errors_and_cross_owner_records_are_not_found(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        Sanctum::actingAs($owner);
        $archived = Client::factory()->for($owner)->create(['name' => 'Acme', 'name_key' => 'acme']);
        $archived->delete();
        Client::factory()->for($owner)->create(['name' => 'Acme', 'name_key' => 'acme']);

        $this->postJson('/api/clients/'.$archived->id.'/restore')
            ->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->assertSoftDeleted($archived);

        $foreign = Client::factory()->for($otherUser)->create();
        $this->getJson('/api/clients/'.$foreign->id)->assertNotFound();
        $this->deleteJson('/api/clients/'.$foreign->id)->assertNotFound();
    }

    public function test_archived_clients_can_be_restored_and_contacts_become_available_again(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->for($user)->create();
        $contact = $client->contacts()->create(['name' => 'Jane Doe']);
        $client->delete();

        $this->postJson('/api/clients/'.$client->id.'/restore')
            ->assertOk()->assertJsonPath('data.archived_at', null);
        $this->getJson('/api/clients/'.$client->id.'/contacts')
            ->assertOk()->assertJsonPath('data.0.id', $contact->id);
    }

    public function test_archived_clients_cannot_be_updated_and_active_clients_cannot_be_restored(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->for($user)->create(['name' => 'Archived Co', 'notes' => 'Original']);
        $client->delete();

        $this->putJson('/api/clients/'.$client->id, ['notes' => 'Changed'])->assertNotFound();
        $this->assertSame('Original', $client->fresh()->notes);

        $active = Client::factory()->for($user)->create();
        $this->postJson('/api/clients/'.$active->id.'/restore')->assertNotFound();
    }

    public function test_cross_owner_client_and_contact_mutations_are_not_found(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $client = Client::factory()->for($otherUser)->create();
        $contact = $client->contacts()->create(['name' => 'Foreign Contact']);
        Sanctum::actingAs($owner);

        $this->putJson('/api/clients/'.$client->id, ['name' => 'Changed'])->assertNotFound();
        $this->postJson('/api/clients/'.$client->id.'/restore')->assertNotFound();
        $this->postJson('/api/clients/'.$client->id.'/contacts', ['name' => 'New'])->assertNotFound();
        $this->putJson('/api/clients/'.$client->id.'/contacts/'.$contact->id, ['name' => 'Changed'])->assertNotFound();
        $this->deleteJson('/api/clients/'.$client->id.'/contacts/'.$contact->id)->assertNotFound();
    }

    public function test_client_and_contact_validation_and_duplicate_updates_are_rejected(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/clients', [])->assertUnprocessable()
            ->assertJsonValidationErrors(['type', 'name']);

        $client = Client::factory()->for($user)->create(['name' => 'Acme', 'name_key' => 'acme']);
        $otherClient = Client::factory()->for($user)->create(['name' => 'Beta', 'name_key' => 'beta']);

        $this->putJson('/api/clients/'.$otherClient->id, ['name' => ' ACME '])
            ->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->postJson('/api/clients/'.$client->id.'/contacts', [])->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_contact_access_and_invalid_list_parameters_are_scoped(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $client = Client::factory()->for($owner)->create();
        $contact = $client->contacts()->create(['name' => 'Jane Doe', 'email' => 'jane@example.test']);
        Sanctum::actingAs($owner);

        $this->getJson('/api/clients/'.$client->id.'/contacts/'.$contact->id)
            ->assertOk()->assertJsonPath('data.name', 'Jane Doe');
        $this->getJson('/api/clients?per_page=101')->assertUnprocessable();
        $this->getJson('/api/clients?page=0')->assertUnprocessable();
        $this->getJson('/api/clients?search[]=name')->assertUnprocessable();
        $this->getJson('/api/clients?sort[]=name')->assertUnprocessable();
        $this->getJson('/api/clients?status[]=active')->assertUnprocessable();
        $this->getJson('/api/clients?per_page[]=10')->assertUnprocessable();
        $this->getJson('/api/clients?filter[type][]=company')->assertUnprocessable();

        $foreign = Client::factory()->for($otherUser)->create();
        $foreignContact = $foreign->contacts()->create(['name' => 'Foreign Contact']);
        $this->getJson('/api/clients/'.$foreign->id.'/contacts/'.$foreignContact->id)->assertNotFound();

        $client->delete();
        $this->putJson('/api/clients/'.$client->id.'/contacts/'.$contact->id, ['name' => 'Updated'])
            ->assertNotFound();
        $this->deleteJson('/api/clients/'.$client->id.'/contacts/'.$contact->id)->assertNotFound();
    }

    public function test_contact_search_and_second_page_are_supported(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $first = Client::factory()->for($user)->create(['name' => 'Alpha', 'name_key' => 'alpha']);
        $first->contacts()->create(['name' => 'Searchable Contact']);
        Client::factory()->for($user)->create(['name' => 'Beta', 'name_key' => 'beta']);

        $this->getJson('/api/clients?search=searchable')
            ->assertOk()->assertJsonPath('data.0.name', 'Alpha');
        $this->getJson('/api/clients?per_page=1&page=2')
            ->assertOk()->assertJsonPath('data.0.name', 'Beta');
    }
}
