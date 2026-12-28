<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Http\CsrfToken;
use App\Http\ErrorCode;
use App\Http\JsonResponse;
use App\Http\MalformedRequest;
use App\Http\Request;
use App\Services\AuthService;
use App\Services\PasswordChangeResult;
use App\Services\PasswordChangeStatus;
use App\Services\PasswordService;

/** Het wachtwoord wijzigen vanuit het beheer. */
final class PasswordController
{
    private const INCOMPLETE_MESSAGE = 'Vul uw huidige en uw nieuwe wachtwoord in.';

    public function __construct(
        private readonly PasswordService $passwords,
        private readonly AuthService $auth,
        private readonly CsrfToken $csrfToken,
    ) {
    }

    public function update(Request $request): JsonResponse
    {
        try {
            $body = $request->jsonBody();
        } catch (MalformedRequest) {
            return JsonResponse::error(ErrorCode::ValidationError, self::INCOMPLETE_MESSAGE, 400);
        }

        $current = $body['currentPassword'] ?? null;
        $new = $body['newPassword'] ?? null;

        if (!is_string($current) || !is_string($new) || $current === '' || $new === '') {
            return JsonResponse::error(ErrorCode::ValidationError, self::INCOMPLETE_MESSAGE, 400);
        }

        return $this->respondTo($this->passwords->change($current, $new, $request->clientIp()));
    }

    private function respondTo(PasswordChangeResult $result): JsonResponse
    {
        return match ($result->status) {
            // Dezelfde vorm als na het inloggen: de sessie is vernieuwd, dus
            // de frontend heeft het nieuwe token nodig.
            PasswordChangeStatus::Success => JsonResponse::success([
                'loggedIn' => true,
                'username' => $this->auth->username(),
                'csrfToken' => $this->csrfToken->issue(),
            ]),

            PasswordChangeStatus::Invalid => JsonResponse::error(
                ErrorCode::ValidationError,
                'Het wachtwoord is niet gewijzigd.',
                400,
            )->withDetails(['errors' => $result->errors]),

            // Bewust geen 401: de sessie is nog goed, alleen de invoer niet.
            PasswordChangeStatus::WrongCurrent => $result->remainingAttempts === 0
                ? self::blockedResponse()
                : JsonResponse::error(
                    ErrorCode::ValidationError,
                    sprintf(
                        'Het huidige wachtwoord klopt niet. Nog %d %s.',
                        $result->remainingAttempts,
                        $result->remainingAttempts === 1 ? 'poging' : 'pogingen',
                    ),
                    400,
                ),

            PasswordChangeStatus::Blocked => self::blockedResponse(),
        };
    }

    private static function blockedResponse(): JsonResponse
    {
        return JsonResponse::error(
            ErrorCode::RateLimited,
            'Te vaak een verkeerd wachtwoord ingevuld. Probeer het over een kwartier opnieuw.',
            429,
        );
    }
}
