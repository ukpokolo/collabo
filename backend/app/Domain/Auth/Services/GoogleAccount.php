<?php

namespace App\Domain\Auth\Services;

use App\Domain\Boards\Services\BoardService;
use App\Domain\Users\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** Finds, links or creates the Collabo account behind a verified Google sign-in. */
class GoogleAccount
{
    public function __construct(private readonly BoardService $boards) {}

    /** @param array<string, mixed> $claims already verified by GoogleIdToken */
    public function resolve(array $claims): User
    {
        if ($user = User::where('google_id', $claims['sub'])->first()) {
            return $user;
        }

        $email = strtolower($claims['email']);

        return DB::transaction(function () use ($claims, $email) {
            $user = User::where('email', $email)->lockForUpdate()->first();

            if (! $user) {
                return $this->create($claims, $email);
            }

            $this->link($user, $claims, $email);

            return $user;
        });
    }

    /** @param array<string, mixed> $claims */
    private function create(array $claims, string $email): User
    {
        $name = trim((string) ($claims['name'] ?? '')) ?: Str::before($email, '@');

        $user = new User([
            'name' => Str::limit($name, 80, ''),
            'email' => $email,
            // Unusable on purpose; "Forgot password" sets a real one.
            'password' => Str::random(64),
        ]);
        $user->forceFill(['google_id' => $claims['sub'], 'email_verified_at' => now()])->save();

        $this->firstBoard($user);

        return $user;
    }

    /** @param array<string, mixed> $claims */
    private function link(User $user, array $claims, string $email): void
    {
        // Google only vouches for who owns a mailbox now when it runs it:
        // Gmail, or a Workspace domain (the "hd" claim).
        $googleRunsMailbox = str_ends_with($email, '@gmail.com') || ! empty($claims['hd']);

        if (! $googleRunsMailbox || $user->google_id !== null) {
            throw ValidationException::withMessages([
                'credential' => 'An account with this email already exists. Sign in with your password.',
            ]);
        }

        $unverified = $user->email_verified_at === null;

        if ($unverified) {
            // Someone else may have signed up with this address and chosen the
            // password, so it must not survive the real owner arriving.
            $user->password = Str::random(64);
            $user->tokens()->delete();
        }

        $user->forceFill([
            'google_id' => $claims['sub'],
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        if ($unverified) {
            $this->firstBoard($user);
        }
    }

    private function firstBoard(User $user): void
    {
        $this->boards->createFor($user, Str::limit($user->name, 60, '')."'s board");
    }
}
