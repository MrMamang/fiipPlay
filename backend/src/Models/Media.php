<?php

declare(strict_types=1);

namespace FlipPlay\Models;

class Media
{
    public function __construct(
        protected int $id,
        protected string $title,
        protected array $genres,
        protected int $year,
        protected ?float $score = null,
        protected bool $available = true,
    ) {
        if ($this->score !== null && ($this->score < 0.0 || $this->score > 10.0)) {
            $this->score = null;
        }
    }

    public function getId(): int
    {
        return $this->id;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getGenres(): array
    {
        return $this->genres;
    }

    public function getYear(): int
    {
        return $this->year;
    }

    public function getScore(): ?float
    {
        return $this->score;
    }

    public function isAvailable(): bool
    {
        return $this->available;
    }

    public function setAvailable(bool $available): void
    {
        $this->available = $available;
    }

    public function getInfo(): string
    {
        return sprintf('%s (%d) | %s', $this->title, $this->year, implode(', ', $this->genres));
    }
}

