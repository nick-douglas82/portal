<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FortifyAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_successful_login_returns_json_without_redirecting(): void
    {
        $user = User::factory()->create();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response
            ->assertOk()
            ->assertJson(['two_factor' => false])
            ->assertHeaderMissing('Location');
    }

    public function test_logout_returns_no_content(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/logout')
            ->assertNoContent();
    }
}
