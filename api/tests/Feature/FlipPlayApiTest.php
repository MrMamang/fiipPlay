<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_media_crud_and_search_flow(): void
    {
        $create = $this->postJson('/api/media', [
            'title' => 'Frieren: Beyond Journey\'s End',
            'type' => 'anime',
            'genres' => ['Adventure', 'Fantasy'],
            'year' => 2023,
            'score' => 9.3,
            'episodes' => 28,
            'status' => 'Selesai tayang',
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.title', 'Frieren: Beyond Journey\'s End');

        $mediaId = $create->json('data.id');

        $this->getJson('/api/media?search=frieren')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/media/{$mediaId}")
            ->assertOk()
            ->assertJsonStructure(['data' => ['id', 'title', 'users']]);

        $this->patchJson("/api/media/{$mediaId}", ['score' => 9.5])
            ->assertOk()
            ->assertJsonPath('data.score', 9.5);

        $this->deleteJson("/api/media/{$mediaId}")
            ->assertOk()
            ->assertJsonPath('message', 'Media berhasil dihapus');

        $this->getJson("/api/media/{$mediaId}")
            ->assertNotFound();
    }

    public function test_media_validation_rejects_empty_and_duplicate_title(): void
    {
        $this->postJson('/api/media', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'type', 'genres', 'year']);

        Media::create([
            'title' => 'Cowboy Bebop',
            'type' => 'anime',
            'genres' => ['Action'],
            'year' => 1998,
        ]);

        $this->postJson('/api/media', [
            'title' => 'Cowboy Bebop',
            'type' => 'anime',
            'genres' => ['Action'],
            'year' => 1998,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);
    }

    public function test_user_collection_attach_conflict_and_detach(): void
    {
        $user = User::factory()->create(['name' => 'Alya']);
        $media = Media::create([
            'title' => 'Your Name',
            'type' => 'movie',
            'genres' => ['Romance'],
            'year' => 2016,
            'duration_minutes' => 106,
        ]);

        $this->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])
            ->assertCreated();

        $this->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])
            ->assertStatus(409);

        $this->getJson("/api/users/{$user->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data.collection');

        $this->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertOk();

        $this->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertNotFound();
    }
}
