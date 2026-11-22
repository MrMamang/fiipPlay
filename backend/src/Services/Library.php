<?php

declare(strict_types=1);

namespace FlipPlay\Services;

use FlipPlay\Models\Media;

class Library
{
    private array $items = [];

    public function __construct(array $items = [])
    {
        foreach ($items as $item) {
            if ($item instanceof Media) {
                $this->addMedia($item);
            }
        }
    }

    public function addMedia(Media $media): bool
    {
        $id = $media->getId();
        if (isset($this->items[$id])) {
            return false;
        }
        $this->items[$id] = $media;
        return true;
    }

    public function listAvailable(): array
    {
        return array_values(array_filter(
            $this->items,
            fn(Media $media): bool => $media->isAvailable(),
        ));
    }

    public function searchByTitle(string $keyword): array
    {
        return array_values(array_filter(
            $this->items,
            fn(Media $media): bool => stripos($media->getTitle(), $keyword) !== false,
        ));
    }

    public function findById(int $id): ?Media
    {
        return $this->items[$id] ?? null;
    }

    public function getDetail(int $id): string
    {
        $media = $this->findById($id);
        return $media ? $media->getInfo() : "Media #{$id} tidak ditemukan.";
    }
}

