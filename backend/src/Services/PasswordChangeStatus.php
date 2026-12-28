<?php

declare(strict_types=1);

namespace App\Services;

/** De mogelijke uitkomsten van het wijzigen van het beheerwachtwoord. */
enum PasswordChangeStatus
{
    case Success;

    /** Het nieuwe wachtwoord voldoet niet aan de eisen. */
    case Invalid;

    /** Het huidige wachtwoord klopt niet. */
    case WrongCurrent;

    case Blocked;
}
