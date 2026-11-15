<?php

declare(strict_types=1);

namespace App\Tests\Http;

use App\Http\ErrorCode;
use App\Http\JsonResponse;
use PHPUnit\Framework\TestCase;

/**
 * De cache-instructie bij een antwoord. Publieke content mag even bewaard
 * worden; al het andere krijgt geen cache-instructie mee.
 */
final class JsonResponseTest extends TestCase
{
    public function testHasNoCacheInstructionByDefault(): void
    {
        self::assertNull(JsonResponse::success(['a' => 1])->cacheControl());
        self::assertNull(JsonResponse::error(ErrorCode::NotFound, 'Niet gevonden.', 404)->cacheControl());
    }

    public function testCanBeCachedPubliclyForAFewSeconds(): void
    {
        $response = JsonResponse::success(['a' => 1])->cacheFor(60);

        self::assertSame('public, max-age=60', $response->cacheControl());
        self::assertSame(200, $response->status);
        self::assertSame(['success' => true, 'data' => ['a' => 1]], $response->body);
    }
}
