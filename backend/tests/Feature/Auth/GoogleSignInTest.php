<?php

namespace Tests\Feature\Auth;

use App\Domain\Users\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use OpenSSLAsymmetricKey;
use Tests\TestCase;

class GoogleSignInTest extends TestCase
{
    use RefreshDatabase;

    private const CLIENT_ID = 'test-client.apps.googleusercontent.com';

    private OpenSSLAsymmetricKey $key;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.google.client_id' => self::CLIENT_ID]);

        $this->key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);

        // Google publishes PEM certificates; a bare public key verifies the same way.
        Http::fake(['www.googleapis.com/*' => Http::response(['kid-1' => openssl_pkey_get_details($this->key)['key']])]);
    }

    private function token(array $claims = [], array $header = [], ?OpenSSLAsymmetricKey $signWith = null): string
    {
        $encode = fn (string $v) => rtrim(strtr(base64_encode($v), '+/', '-_'), '=');

        $body = $encode(json_encode($header + ['alg' => 'RS256', 'kid' => 'kid-1'])).'.'.$encode(json_encode($claims + [
            'iss' => 'https://accounts.google.com',
            'aud' => self::CLIENT_ID,
            'exp' => now()->addHour()->timestamp,
            'sub' => 'google-123',
            'email' => 'Ada@gmail.com',
            'email_verified' => true,
            'name' => 'Ada Lovelace',
        ]));

        openssl_sign($body, $signature, $signWith ?? $this->key, OPENSSL_ALGO_SHA256);

        return $body.'.'.$encode($signature);
    }

    private function signIn(string $token)
    {
        return $this->postJson('/api/auth/google', ['credential' => $token]);
    }

    public function test_the_button_is_off_until_a_client_id_is_configured(): void
    {
        config(['services.google.client_id' => null]);

        $this->getJson('/api/auth/google')->assertOk()->assertExactJson(['client_id' => null]);
        $this->signIn($this->token())->assertNotFound();
    }

    public function test_a_new_person_gets_a_verified_account_and_a_board(): void
    {
        $this->signIn($this->token())->assertOk()->assertJsonStructure(['user', 'token']);

        $user = User::sole();
        $this->assertSame('ada@gmail.com', $user->email);
        $this->assertNotNull($user->email_verified_at);
        $this->assertCount(1, $user->boards);

        // Second time round it is the same account.
        $this->signIn($this->token())->assertOk();
        $this->assertSame(1, User::count());
    }

    public function test_it_links_an_existing_verified_account_and_keeps_its_password(): void
    {
        $user = User::factory()->create(['email' => 'ada@gmail.com', 'password' => 'secret123']);

        $this->signIn($this->token())->assertOk()->assertJsonPath('user.id', $user->id);

        $this->assertSame('google-123', $user->fresh()->google_id);
        $this->assertTrue(Hash::check('secret123', $user->fresh()->password));
    }

    public function test_a_password_set_by_whoever_never_verified_the_address_is_discarded(): void
    {
        $user = User::factory()->unverified()->create(['email' => 'ada@gmail.com', 'password' => 'attacker123']);

        $this->signIn($this->token())->assertOk();

        $this->assertFalse(Hash::check('attacker123', $user->fresh()->password));
        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_it_will_not_link_an_address_google_does_not_host(): void
    {
        User::factory()->create(['email' => 'ada@example.com']);

        $this->signIn($this->token(['email' => 'ada@example.com']))->assertJsonValidationErrorFor('credential');

        $this->assertNull(User::sole()->google_id);
    }

    public function test_it_rejects_tokens_it_cannot_trust(): void
    {
        $stranger = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);

        $bad = [
            'another app' => $this->token(['aud' => 'someone-else']),
            'expired' => $this->token(['exp' => now()->subHour()->timestamp]),
            'wrong issuer' => $this->token(['iss' => 'https://evil.example']),
            'unverified email' => $this->token(['email_verified' => false]),
            'forged signature' => $this->token(signWith: $stranger),
            'unsigned' => $this->token(header: ['alg' => 'none']),
            'nonsense' => 'not-a-token',
        ];

        foreach ($bad as $case => $token) {
            $this->assertSame(422, $this->signIn($token)->status(), $case);
        }

        $this->assertSame(0, User::count());
    }
}
