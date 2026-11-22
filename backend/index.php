<?php

declare(strict_types=1);

// Jalankan lewat terminal: php backend/index.php
spl_autoload_register(function (string $class): void {
    $prefix = 'FlipPlay\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = str_replace('\\', '/', substr($class, strlen($prefix)));
    $file = __DIR__ . '/src/' . $relative . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

use FlipPlay\Models\Anime;
use FlipPlay\Models\Media;
use FlipPlay\Models\Movie;
use FlipPlay\Models\User;
use FlipPlay\Services\Library;

function mediaTypeLabel(Media $media): string
{
    return $media instanceof Anime ? 'Anime' : 'Film';
}

$library = new Library();

$fma = new Anime(1, 'Fullmetal Alchemist: Brotherhood', ['Action', 'Adventure'], 2009, 9.1, 64, 'Selesai tayang');
$bebop = new Anime(2, 'Cowboy Bebop', ['Action', 'Sci-Fi'], 1998, 8.7, 26, 'Selesai tayang');
$yourName = new Movie(3, 'Your Name', ['Romance', 'Drama'], 2016, 8.8, 106);
$archived = new Movie(4, 'Suzume', ['Adventure', 'Fantasy'], 2022, 12.0, 122);
$archived->setAvailable(false);

echo "FlipPlay Library\n";
echo "================\n\n";

echo "Menambahkan media\n\n";
foreach ([$fma, $bebop, $yourName, $bebop] as $item) {
    if ($library->addMedia($item)) {
        echo "- {$item->getTitle()} ditambahkan\n";
    } else {
        echo "  ! {$item->getTitle()} sudah ada di library\n";
    }
}
$library->addMedia($archived);

echo "\nMedia tersedia\n\n";
foreach ($library->listAvailable() as $index => $media) {
    $score = $media->getScore() !== null ? (string) $media->getScore() : '–';
    $num = $index + 1;
    echo "{$num}. {$media->getTitle()} (" . mediaTypeLabel($media) . ") - Skor {$score}\n";
}

foreach (['bebop', 'xyz'] as $query) {
    echo "\nPencarian \"{$query}\"\n";
    $results = $library->searchByTitle($query);
    if (!$results) {
        echo "Tidak ada media yang cocok dengan \"{$query}\".\n";
        continue;
    }
    echo "\n";
    foreach ($results as $media) {
        echo "- {$media->getTitle()} (" . mediaTypeLabel($media) . ")\n";
    }
}

echo "\nDetail media #1\n" . $library->getDetail(1) . "\n";
echo "\nDetail media #3\n" . $library->getDetail(3) . "\n";

$user = new User(1, 'Alya');
$user->addToCollection($bebop);
$user->addToCollection($yourName);
$user->addToCollection($bebop);

echo "\nKoleksi {$user->getName()}\n\n";
foreach ($user->getCollection() as $index => $media) {
    $num = $index + 1;
    echo "{$num}. {$media->getTitle()}\n";
}

if ($user->removeFromCollection($bebop->getId())) {
    echo "   {$bebop->getTitle()} dihapus dari koleksi\n";
}

echo "\nKoleksi {$user->getName()} (setelah perubahan)\n\n";
foreach ($user->getCollection() as $index => $media) {
    $num = $index + 1;
    echo "{$num}. {$media->getTitle()}\n";
}

assert($archived->getScore() === null && count($library->listAvailable()) === 3 && count($user->getCollection()) === 1);
