<?php

declare(strict_types=1);

namespace FlipPlay\Models;

class Movie extends Media
{
    public function __construct(
        int $id,
        string $title,
        array $genres,
        int $year,
        ?float $score,
        private int $durationMinutes,
        bool $available = true,
    ) {
        parent::__construct($id, $title, $genres, $year, $score, $available);
    }

    public function getDuration(): int
    {
        return $this->durationMinutes;
    }

    public function getInfo(): string
    {
        return sprintf(
            '%s | Film | %d menit | %s',
            $this->title,
            $this->durationMinutes,
            implode(', ', $this->genres),
        );
    }
}

