<?php

namespace App\Domain\Auth\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * Checks the ID token the Google button hands to the browser. The signature is
 * verified here against Google's published certificates, so nothing the client
 * says about itself is trusted.
 */
class GoogleIdToken
{
    private const CERTS_URL = 'https://www.googleapis.com/oauth2/v1/certs';

    private const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

    private const LEEWAY_SECONDS = 60;

    /** @return array<string, mixed>|null the claims, or null if the token can't be trusted */
    public function verify(string $token, string $clientId): ?array
    {
        $parts = explode('.', $token);

        if (count($parts) !== 3) {
            return null;
        }

        $header = $this->decodeJson($parts[0]);
        $claims = $this->decodeJson($parts[1]);
        $signature = $this->decode($parts[2]);

        // Only RS256: never let the token choose a weaker algorithm.
        if (! $header || ! $claims || $signature === null || ($header['alg'] ?? null) !== 'RS256') {
            return null;
        }

        $certificate = $this->certificate((string) ($header['kid'] ?? ''));

        if ($certificate === null
            || openssl_verify($parts[0].'.'.$parts[1], $signature, $certificate, OPENSSL_ALGO_SHA256) !== 1) {
            return null;
        }

        $valid = in_array($claims['iss'] ?? null, self::ISSUERS, true)
            && ($claims['aud'] ?? null) === $clientId
            && (int) ($claims['exp'] ?? 0) > now()->timestamp - self::LEEWAY_SECONDS
            && is_string($claims['sub'] ?? null) && $claims['sub'] !== ''
            && is_string($claims['email'] ?? null) && $claims['email'] !== ''
            && in_array($claims['email_verified'] ?? false, [true, 'true'], true);

        return $valid ? $claims : null;
    }

    /** Google rotates its keys, so an unknown id is worth one fresh download. */
    private function certificate(string $kid): ?string
    {
        $certificates = Cache::get('google-certs');

        if (! isset($certificates[$kid])) {
            $certificates = Http::timeout(5)->get(self::CERTS_URL)->throw()->json();
            Cache::put('google-certs', $certificates, now()->addHour());
        }

        return $certificates[$kid] ?? null;
    }

    private function decode(string $value): ?string
    {
        $decoded = base64_decode(strtr($value, '-_', '+/'), true);

        return $decoded === false ? null : $decoded;
    }

    /** @return array<string, mixed>|null */
    private function decodeJson(string $value): ?array
    {
        $decoded = json_decode($this->decode($value) ?? '', true);

        return is_array($decoded) ? $decoded : null;
    }
}
