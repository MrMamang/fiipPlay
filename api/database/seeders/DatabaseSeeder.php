<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $alya = User::factory()->create([
            'name' => 'Alya',
            'email' => 'alya@flipplay.id',
            'role' => 'user',
            'password' => Hash::make('password123'),
        ]);

        $bima = User::factory()->create([
            'name' => 'Bima',
            'email' => 'bima@flipplay.id',
            'role' => 'creator',
            'password' => Hash::make('password123'),
        ]);

        Media::create([
            'creator_id' => $bima->id,
            'title' => 'Fullmetal Alchemist: Brotherhood',
            'type' => 'anime',
            'genres' => ['Action', 'Adventure'],
            'year' => 2009,
            'score' => 9.1,
            'episodes' => 64,
            'status' => 'Selesai tayang',
            'is_available' => true,
        ]);

        $bebop = Media::create([
            'creator_id' => $bima->id,
            'title' => 'Cowboy Bebop',
            'type' => 'anime',
            'genres' => ['Action', 'Sci-Fi'],
            'year' => 1998,
            'score' => 8.7,
            'episodes' => 26,
            'status' => 'Selesai tayang',
            'is_available' => true,
        ]);

        $yourName = Media::create([
            'creator_id' => $bima->id,
            'title' => 'Your Name',
            'type' => 'movie',
            'genres' => ['Romance', 'Drama'],
            'year' => 2016,
            'score' => 8.8,
            'duration_minutes' => 106,
            'is_available' => true,
        ]);

        Media::create([
            'creator_id' => $bima->id,
            'title' => 'Suzume',
            'type' => 'movie',
            'genres' => ['Adventure', 'Fantasy'],
            'year' => 2022,
            'score' => null,
            'duration_minutes' => 122,
            'is_available' => false,
        ]);

        $alya->media()->attach([$bebop->id, $yourName->id]);
    }
}
