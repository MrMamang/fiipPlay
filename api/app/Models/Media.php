<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    protected $table = 'media';

    protected $fillable = [
        'title',
        'type',
        'genres',
        'year',
        'score',
        'episodes',
        'status',
        'duration_minutes',
        'is_available',
    ];

    protected function casts(): array
    {
        return [
            'genres' => 'array',
            'year' => 'integer',
            'score' => 'float',
            'episodes' => 'integer',
            'duration_minutes' => 'integer',
            'is_available' => 'boolean',
        ];
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('is_available', true);
    }
}
