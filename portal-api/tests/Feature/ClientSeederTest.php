<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Database\Seeders\ClientSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class ClientSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_seeder_creates_one_hundred_owned_clients_with_both_types_and_varied_contacts(): void
    {
        $user = User::factory()->create();

        Artisan::call('db:seed', ['--class' => ClientSeeder::class]);

        $clients = Client::withTrashed()->where('user_id', $user->id);

        $this->assertSame(100, (clone $clients)->count());
        $this->assertSame(50, (clone $clients)->where('type', 'company')->count());
        $this->assertSame(50, (clone $clients)->where('type', 'individual')->count());
        $this->assertSame(80, (clone $clients)->whereNull('deleted_at')->count());
        $this->assertSame(20, (clone $clients)->whereNotNull('deleted_at')->count());
        $this->assertSame(100, (clone $clients)->distinct('name_key')->count('name_key'));

        $contactDistribution = (clone $clients)
            ->withCount('contacts')
            ->get()
            ->groupBy('contacts_count')
            ->map->count();

        $this->assertSame(25, $contactDistribution->get(0));
        $this->assertSame(25, $contactDistribution->get(1));
        $this->assertSame(25, $contactDistribution->get(2));
        $this->assertSame(25, $contactDistribution->get(3));
    }
}
