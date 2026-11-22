<?php

declare(strict_types=1);

namespace FlipPlay\Models;

class Anime extends Media
{
    public function __construct(
        int $id,
        string $title,
        array $genres,
        int $year,
        ?float $score,
        private int $episodes,
        private string $status,
        bool $available = true,
    ) {
        parent::__construct($id, $title, $genres, $year, $score, $available);
    }

    public function getEpisodes(): int
    {
        return $this->episodes;
    }

    public function getInfo(): string
    {
        return sprintf(
            '%s | Anime | %d episode | %s | %s',
            $this->title,
            $this->episodes,
            $this->status,
            implode(', ', $this->genres),
        );
    }
}

