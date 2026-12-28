<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Rating extends Model
{
    public const LABELS = [
        1 => 'Sangat Buruk',
        2 => 'Buruk',
        3 => 'Cukup',
        4 => 'Baik',
        5 => 'Sangat Baik',
    ];

    protected $fillable = [
        'user_id',
        'media_id',
        'rating',
    ];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'media_id' => 'integer',
            'rating' => 'integer',
        ];
    }

    public function getLabelAttribute(): ?string
    {
        return self::LABELS[$this->rating] ?? null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }
}
