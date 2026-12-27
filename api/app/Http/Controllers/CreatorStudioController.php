<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class CreatorStudioController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $media = Media::where('creator_id', auth('api')->id())->paginate(10);

        return MediaResource::collection($media);
    }

    public function show(Media $media): MediaResource|JsonResponse
    {
        if ($media->creator_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Konten bukan milik creator ini',
            ], 403);
        }

        $media->load('users');

        return new MediaResource($media);
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['creator_id'] = auth('api')->id();

        if ($request->hasFile('file_path')) {
            $data['file_path'] = $request->file('file_path')->store('media', 'public');
        }

        $media = Media::create($data)->refresh();

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(201);
    }

    public function update(StoreMediaRequest $request, Media $media): MediaResource|JsonResponse
    {
        if ($media->creator_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Konten bukan milik creator ini',
            ], 403);
        }

        $data = $request->validated();

        if ($request->hasFile('file_path')) {
            if ($media->file_path) {
                Storage::disk('public')->delete($media->file_path);
            }
            $data['file_path'] = $request->file('file_path')->store('media', 'public');
        }

        $media->update($data);

        return new MediaResource($media);
    }

    public function destroy(Media $media): JsonResponse
    {
        if ($media->creator_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Forbidden. Konten bukan milik creator ini',
            ], 403);
        }

        if ($media->file_path) {
            Storage::disk('public')->delete($media->file_path);
        }

        $media->delete();

        return response()->json([
            'message' => 'Konten berhasil dihapus dari Creator Studio',
        ]);
    }
}
