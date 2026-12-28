<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Media extends Model
{
    protected $table = 'media';

    protected $fillable = [
        'creator_id',
        'title',
        'type',
        'genres',
        'year',
        'score',
        'episodes',
        'status',
        'duration_minutes',
        'is_available',
        'file_path',
    ];

    protected function casts(): array
    {
        return [
            'creator_id' => 'integer',
            'genres' => 'array',
            'year' => 'integer',
            'score' => 'float',
            'episodes' => 'integer',
            'duration_minutes' => 'integer',
            'is_available' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    public function ratings(): HasMany
    {
        return $this->hasMany(Rating::class);
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('is_available', true);
    }
}
