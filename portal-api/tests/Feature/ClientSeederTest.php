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

        $this->assertSame(100, Client::query()->where('user_id', $user->id)->count());
        $this->assertSame(50, Client::query()->where('user_id', $user->id)->where('type', 'company')->count());
        $this->assertSame(50, Client::query()->where('user_id', $user->id)->where('type', 'individual')->count());
        $this->assertGreaterThan(0, Client::query()->where('user_id', $user->id)->has('contacts')->count());
        $this->assertSame(100, Client::query()->where('user_id', $user->id)->distinct('name_key')->count('name_key'));
    }
}
