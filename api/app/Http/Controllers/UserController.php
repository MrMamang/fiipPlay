<?php

namespace App\Http\Controllers;

use App\Http\Requests\AddToCollectionRequest;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class UserController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $users = User::with('media')->paginate(10);

        return UserResource::collection($users);
    }

    public function show(User $user): UserResource
    {
        $user->load('media');

        return new UserResource($user);
    }

    public function addToCollection(AddToCollectionRequest $request, User $user): JsonResponse
    {
        if ($user->id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Tidak dapat mengubah koleksi akun lain',
            ], 403);
        }

        $mediaId = $request->validated('media_id');

        if ($user->media()->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi',
            ], 409);
        }

        try {
            $user->media()->attach($mediaId);
        } catch (QueryException $e) {
            // Tangani duplicate key dari request paralel (MySQL 1062 / SQLite 19).
            if (in_array($e->errorInfo[1] ?? null, [1062, 19], true)) {
                return response()->json([
                    'message' => 'Media sudah ada di koleksi',
                ], 409);
            }
            throw $e;
        }

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi',
        ], 201);
    }

    public function removeFromCollection(User $user, Media $media): JsonResponse
    {
        if ($user->id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Tidak dapat mengubah koleksi akun lain',
            ], 403);
        }

        if (! $user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi',
        ]);
    }
}
