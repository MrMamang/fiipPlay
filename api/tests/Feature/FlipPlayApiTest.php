<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use Tymon\JWTAuth\Facades\JWTAuth;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    private function createUserWithToken(string $role = 'user', string $email = 'user@flipplay.id'): array
    {
        $user = User::factory()->create([
            'email' => $email,
            'role' => $role,
            'password' => Hash::make('password123'),
        ]);

        $token = JWTAuth::fromUser($user);

        return [$user, $token];
    }

    private function resetAuthState(): void
    {
        app('auth')->forgetGuards();
        app('tymon.jwt')->unsetToken();
        JWTAuth::unsetToken();
        $this->flushHeaders();
    }

    public function test_auth_register_login_me_and_logout_flow(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Raka',
            'email' => 'raka@flipplay.id',
            'password' => 'secret123',
            'role' => 'creator',
        ])->assertCreated()
            ->assertJsonPath('user.role', 'creator');

        $this->postJson('/api/login', [
            'email' => 'raka@flipplay.id',
            'password' => 'wrongpass',
        ])->assertUnauthorized();

        $login = $this->postJson('/api/login', [
            'email' => 'raka@flipplay.id',
            'password' => 'secret123',
        ])->assertOk()
            ->assertJsonStructure(['message', 'user', 'token']);

        $token = $login->json('token');

        $this->resetAuthState();
        $this->getJson('/api/me')->assertUnauthorized();
        $this->get('/api/me')->assertUnauthorized();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'raka@flipplay.id');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Successfully logged out');

        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/me')
            ->assertUnauthorized();
    }

    public function test_public_and_protected_routes_with_role_middleware(): void
    {
        [$creator, $creatorToken] = $this->createUserWithToken('creator', 'creator@flipplay.id');
        [, $userToken] = $this->createUserWithToken('user', 'regular@flipplay.id');

        $media = Media::create([
            'creator_id' => $creator->id,
            'title' => 'Cowboy Bebop',
            'type' => 'anime',
            'genres' => ['Action'],
            'year' => 1998,
        ]);

        // Public routes work without token
        $this->getJson('/api/media')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/media/{$media->id}")->assertOk();

        // Protected route rejects unauthenticated access (401)
        $this->getJson('/api/creator/media')->assertUnauthorized();

        // Role middleware rejects regular user (403)
        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/creator/media')
            ->assertForbidden();

        // Creator can access Creator Studio (200)
        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->getJson('/api/creator/media')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_creator_studio_crud_and_file_upload(): void
    {
        Storage::fake('public');

        [, $creatorToken] = $this->createUserWithToken('creator', 'studio@flipplay.id');

        $file = UploadedFile::fake()->image('frieren.jpg');

        $create = $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->post('/api/creator/media', [
                'title' => 'Frieren: Beyond Journey\'s End',
                'type' => 'anime',
                'genres' => 'Adventure, Fantasy',
                'year' => 2023,
                'score' => 9.3,
                'episodes' => 28,
                'status' => 'Selesai tayang',
                'file_path' => $file,
            ], ['Accept' => 'application/json']);

        $create->assertCreated()
            ->assertJsonPath('data.title', 'Frieren: Beyond Journey\'s End');

        $mediaId = $create->json('data.id');
        $storedPath = $create->json('data.file_path');

        $this->assertNotNull($storedPath);
        Storage::disk('public')->assertExists($storedPath);
        $this->assertStringContainsString('/storage/' . $storedPath, $create->json('data.file_url'));

        // Reject invalid file type (422)
        $invalidFile = UploadedFile::fake()->create('script.pdf', 100, 'application/pdf');
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->post('/api/creator/media', [
                'title' => 'Invalid Cover Media',
                'type' => 'movie',
                'genres' => ['Drama'],
                'year' => 2024,
                'file_path' => $invalidFile,
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file_path']);

        // Update via Creator Studio
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->patchJson("/api/creator/media/{$mediaId}", ['score' => 9.5])
            ->assertOk()
            ->assertJsonPath('data.score', 9.5);

        // Delete via Creator Studio also deletes file
        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->deleteJson("/api/creator/media/{$mediaId}")
            ->assertOk();

        Storage::disk('public')->assertMissing($storedPath);
    }

    public function test_user_collection_requires_auth_and_handles_conflict(): void
    {
        [$user, $token] = $this->createUserWithToken('user', 'alya@flipplay.id');
        $media = Media::create([
            'title' => 'Your Name',
            'type' => 'movie',
            'genres' => ['Romance'],
            'year' => 2016,
            'duration_minutes' => 106,
        ]);

        $this->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])
            ->assertUnauthorized();

        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])
            ->assertCreated();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])
            ->assertStatus(409);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertOk();

        // User lain tidak boleh mengubah koleksi milik user ini (403)
        [, $otherToken] = $this->createUserWithToken('user', 'other@flipplay.id');
        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$otherToken}")
            ->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])
            ->assertForbidden();

        $this->withHeader('Authorization', "Bearer {$otherToken}")
            ->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertForbidden();
    }

    public function test_creator_cannot_modify_other_creators_media_via_media_route(): void
    {
        [$owner] = $this->createUserWithToken('creator', 'owner@flipplay.id');
        [, $otherCreatorToken] = $this->createUserWithToken('creator', 'other-creator@flipplay.id');

        $media = Media::create([
            'creator_id' => $owner->id,
            'title' => 'Owned Anime',
            'type' => 'anime',
            'genres' => ['Drama'],
            'year' => 2022,
        ]);

        $this->withHeader('Authorization', "Bearer {$otherCreatorToken}")
            ->patchJson("/api/media/{$media->id}", ['score' => 1.0])
            ->assertForbidden();

        $this->withHeader('Authorization', "Bearer {$otherCreatorToken}")
            ->deleteJson("/api/media/{$media->id}")
            ->assertForbidden();
    }

    public function test_user_rating_crud_validation_duplicate_and_ownership(): void
    {
        [$userA, $tokenA] = $this->createUserWithToken('user', 'rating-a@flipplay.id');
        [$userB, $tokenB] = $this->createUserWithToken('user', 'rating-b@flipplay.id');

        $media = Media::create([
            'title' => 'Spirited Away',
            'type' => 'movie',
            'genres' => ['Fantasy'],
            'year' => 2001,
            'duration_minutes' => 125,
        ]);

        // Wajib login (401)
        $this->getJson('/api/ratings')->assertUnauthorized();
        $this->postJson('/api/ratings', ['media_id' => $media->id, 'rating' => 5])->assertUnauthorized();

        // Tolak nilai rating tidak valid (422)
        foreach ([0, 6, 3.5, 'abc'] as $invalidRating) {
            $this->resetAuthState();
            $this->withHeader('Authorization', "Bearer {$tokenA}")
                ->postJson('/api/ratings', ['media_id' => $media->id, 'rating' => $invalidRating])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['rating']);
        }

        // Tambah rating valid (identitas diambil dari JWT, bukan user_id payload)
        $this->resetAuthState();
        $created = $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->postJson('/api/ratings', [
                'user_id' => $userB->id,
                'media_id' => $media->id,
                'rating' => 4,
            ])
            ->assertCreated()
            ->assertJsonPath('data.user_id', $userA->id)
            ->assertJsonPath('data.rating', 4)
            ->assertJsonPath('data.rating_label', 'Baik');

        $ratingId = $created->json('data.id');

        // Tolak rating duplikat untuk user & media yang sama (409)
        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->postJson('/api/ratings', ['media_id' => $media->id, 'rating' => 5])
            ->assertStatus(409);

        // User B tidak melihat, mengubah, atau menghapus rating milik User A
        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->getJson('/api/ratings')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->getJson("/api/ratings/{$ratingId}")
            ->assertForbidden();

        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->patchJson("/api/ratings/{$ratingId}", ['rating' => 1])
            ->assertForbidden();

        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->deleteJson("/api/ratings/{$ratingId}")
            ->assertForbidden();

        // Pemilik dapat melihat, mengubah, dan menghapus ratingnya sendiri
        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/ratings')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->patchJson("/api/ratings/{$ratingId}", ['rating' => 5])
            ->assertOk()
            ->assertJsonPath('data.rating', 5)
            ->assertJsonPath('data.rating_label', 'Sangat Baik');

        $this->resetAuthState();
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->deleteJson("/api/ratings/{$ratingId}")
            ->assertOk();
    }
}
