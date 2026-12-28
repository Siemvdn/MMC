<?php

declare(strict_types=1);

namespace App\Services;

/**
 * Leest hoe breed en hoog een geüploade foto is.
 *
 * De site toont elke projectfoto in zijn eigen verhouding, staand of liggend.
 * Met de afmetingen erbij kan de browser de juiste ruimte al vrijhouden
 * voordat de foto binnen is, zodat de pagina tijdens het laden niet verspringt
 * (CLAUDE.md §12, CLS).
 *
 * De afmetingen komen uit het bestand zelf en staan niet in de content: daar
 * zouden ze los van de foto kunnen gaan lopen.
 */
final class ImageDimensions
{
    public function __construct(private readonly string $uploadDirectory)
    {
    }

    /**
     * @param mixed $publicPath Het pad uit de content, zoals `/uploads/foto.webp`.
     *
     * @return array{width: int, height: int}|null `null` als er geen foto is of
     *         als hij niet te lezen is; de site toont hem dan gewoon zonder
     *         vooraf vrijgehouden ruimte.
     */
    public function of(mixed $publicPath): ?array
    {
        if (!is_string($publicPath) || !str_starts_with($publicPath, UploadService::PUBLIC_PREFIX)) {
            return null;
        }

        // basename() houdt het binnen de uploadmap, wat er ook in de content staat.
        $file = $this->uploadDirectory . '/' . basename($publicPath);

        if (!is_file($file)) {
            return null;
        }

        // De @ omdat een beschadigde foto geen reden is om de pagina te laten klappen.
        $size = @getimagesize($file);

        if ($size === false || $size[0] <= 0 || $size[1] <= 0) {
            return null;
        }

        return ['width' => $size[0], 'height' => $size[1]];
    }
}
