<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRatingRequest;
use App\Http\Requests\UpdateRatingRequest;
use App\Http\Resources\RatingResource;
use App\Models\Rating;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RatingController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $ratings = Rating::with('media')
            ->where('user_id', auth('api')->id())
            ->latest('updated_at')
            ->paginate(10);

        return RatingResource::collection($ratings);
    }

    public function show(Rating $rating): RatingResource|JsonResponse
    {
        if ($rating->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Rating bukan milik pengguna ini',
            ], 403);
        }

        $rating->load('media');

        return new RatingResource($rating);
    }

    public function store(StoreRatingRequest $request): JsonResponse
    {
        $userId = auth('api')->id();
        $mediaId = (int) $request->validated('media_id');

        if (Rating::where('user_id', $userId)->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Kamu sudah memberikan rating untuk media ini',
            ], 409);
        }

        try {
            $rating = Rating::create([
                'user_id' => $userId,
                'media_id' => $mediaId,
                'rating' => (int) $request->validated('rating'),
            ]);
        } catch (QueryException $e) {
            // Tangani duplicate key dari request paralel (MySQL 1062 / SQLite 19).
            if (in_array($e->errorInfo[1] ?? null, [1062, 19], true)) {
                return response()->json([
                    'message' => 'Kamu sudah memberikan rating untuk media ini',
                ], 409);
            }
            throw $e;
        }

        $rating->load('media');

        return (new RatingResource($rating))
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateRatingRequest $request, Rating $rating): RatingResource|JsonResponse
    {
        if ($rating->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Rating bukan milik pengguna ini',
            ], 403);
        }

        $rating->update([
            'rating' => (int) $request->validated('rating'),
        ]);

        $rating->load('media');

        return new RatingResource($rating);
    }

    public function destroy(Rating $rating): JsonResponse
    {
        if ($rating->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Rating bukan milik pengguna ini',
            ], 403);
        }

        $rating->delete();

        return response()->json([
            'message' => 'Rating berhasil dihapus',
        ]);
    }
}
