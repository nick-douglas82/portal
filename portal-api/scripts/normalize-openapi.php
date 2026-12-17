<?php

declare(strict_types=1);

$path = $argv[1] ?? null;

if ($path === null) {
    fwrite(STDERR, "An OpenAPI JSON path is required.\n");
    exit(1);
}

$document = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
$document['servers'] = [
    ['url' => '/api'],
];

file_put_contents(
    $path,
    json_encode($document, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)."\n",
);
