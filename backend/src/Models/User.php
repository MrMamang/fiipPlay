<?php

declare(strict_types=1);

namespace FlipPlay\Models;

class User
{
    private array $collection = [];

    public function __construct(
        private int $userId,
        private string $name,
    ) {}

    public function getName(): string
    {
        return $this->name;
    }

    public function addToCollection(Media $media): bool
    {
        $id = $media->getId();
        if (isset($this->collection[$id])) {
            return false;
        }
        $this->collection[$id] = $media;
        return true;
    }

    public function removeFromCollection(int $mediaId): bool
    {
        if (!isset($this->collection[$mediaId])) {
            return false;
        }
        unset($this->collection[$mediaId]);
        return true;
    }

    public function getCollection(): array
    {
        return array_values($this->collection);
    }
}

