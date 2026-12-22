<?php

namespace App\Domain\Auth\Services;

use App\Domain\Auth\Mail\OtpMail;
use App\Domain\Auth\Models\OtpCode;
use App\Domain\Users\Models\User;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class OtpService
{
    public function send(string $email, string $purpose, ?string $name = null): void
    {
        $code = OtpCode::issue($email, $purpose);

        $name ??= User::where('email', $email)->value('name');

        Mail::to($email)->send(new OtpMail($code, $purpose, $name));
    }

    /**
     * For the endpoints that answer the same way whether or not an address is
     * registered. Only real accounts get mail, so letting a delivery failure
     * reach the response would reveal which ones exist. It is logged instead.
     */
    public function trySend(string $email, string $purpose, ?string $name = null): void
    {
        try {
            $this->send($email, $purpose, $name);
        } catch (TransportExceptionInterface $e) {
            report($e);
        }
    }

    public function verify(string $email, string $code, string $purpose): bool
    {
        return OtpCode::consume($email, $code, $purpose);
    }
}
