<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\ClientContact;
use App\Models\User;
use Illuminate\Database\Seeder;

class ClientSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()->first() ?? User::factory()->create();
        $usedNames = Client::withTrashed()
            ->where('user_id', $user->id)
            ->pluck('name_key')
            ->all();
        $usedNames = array_fill_keys($usedNames, true);
        $faker = fake();

        for ($index = 0; $index < 100; $index++) {
            $type = $index % 2 === 0 ? 'company' : 'individual';
            $name = $this->uniqueName($faker, $type, $usedNames);

            $client = Client::factory()
                ->for($user)
                ->state([
                    'type' => $type,
                    'name' => $name,
                    'name_key' => mb_strtolower(trim($name)),
                    'email' => $type === 'company' ? $faker->companyEmail() : $faker->safeEmail(),
                    'phone' => $faker->optional(0.85)->phoneNumber(),
                    'website' => $faker->optional(0.7)->url(),
                    'notes' => $faker->optional(0.6)->paragraph(),
                ])
                ->create();

            ClientContact::factory()
                ->count($index % 4)
                ->for($client)
                ->create();

            if ($index % 5 === 0) {
                $client->delete();
            }
        }
    }

    /** @param array<string, bool> $usedNames */
    private function uniqueName(object $faker, string $type, array &$usedNames): string
    {
        do {
            $name = $type === 'company' ? $faker->company() : $faker->name();
            $nameKey = mb_strtolower(trim($name));
        } while (isset($usedNames[$nameKey]));

        $usedNames[$nameKey] = true;

        return $name;
    }
}
