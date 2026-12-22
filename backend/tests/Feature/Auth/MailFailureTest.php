<?php

namespace Tests\Feature\Auth;

use App\Domain\Users\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Exception\TransportException;
use Tests\TestCase;

class MailFailureTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Exceptions::fake();
        Mail::shouldReceive('to->send')->andThrow(new TransportException('535 Authentication failed'));
    }

    public function test_register_explains_that_the_email_could_not_be_sent(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Ada Lovelace',
            'email' => 'ada@example.com',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
        ])
            ->assertStatus(503)
            ->assertJson(['message' => "We couldn't send your email just now. Please try again in a few minutes."]);

        Exceptions::assertReported(TransportException::class);
    }

    public function test_signing_in_unverified_still_leads_to_the_code_screen(): void
    {
        User::factory()->unverified()->create(['email' => 'ada@example.com', 'password' => 'secret123']);

        $this->postJson('/api/auth/login', ['email' => 'ada@example.com', 'password' => 'secret123'])
            ->assertForbidden()
            ->assertJson(['email_verification_required' => true]);
    }

    public function test_code_requests_do_not_reveal_which_addresses_are_registered(): void
    {
        User::factory()->unverified()->create(['email' => 'ada@example.com']);

        foreach (['/api/auth/forgot-password', '/api/auth/resend-otp'] as $url) {
            $known = $this->postJson($url, ['email' => 'ada@example.com'])->assertOk();
            $unknown = $this->postJson($url, ['email' => 'nobody@example.com'])->assertOk();

            $this->assertSame($unknown->json(), $known->json());
        }

        Exceptions::assertReported(TransportException::class);
    }
}
