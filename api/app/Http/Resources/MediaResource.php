<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'creator_id' => $this->creator_id,
            'title' => $this->title,
            'type' => $this->type,
            'genres' => $this->genres,
            'year' => $this->year,
            'score' => $this->score,
            'episodes' => $this->episodes,
            'status' => $this->status,
            'duration_minutes' => $this->duration_minutes,
            'is_available' => $this->is_available,
            'file_path' => $this->file_path,
            'file_url' => $this->file_path ? asset('storage/' . $this->file_path) : null,
            'creator' => new UserResource($this->whenLoaded('creator')),
            'users' => UserResource::collection($this->whenLoaded('users')),
        ];
    }
}
