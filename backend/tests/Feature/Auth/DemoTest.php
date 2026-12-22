<?php

namespace Tests\Feature\Auth;

use App\Domain\Boards\Models\Board;
use App\Domain\Tasks\Models\Task;
use App\Domain\Users\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class DemoTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_signs_a_visitor_into_a_seeded_board(): void
    {
        $response = $this->postJson('/api/auth/demo')->assertCreated()->assertJsonStructure(['token', 'board_id', 'user' => ['id', 'name', 'email']]);

        $this->withToken($response->json('token'))->getJson('/api/boards')->assertOk()->assertSee('Product launch');

        $this->assertSame(6, Task::count());
        $this->assertSame(3, User::count());
    }

    public function test_each_visitor_gets_a_separate_board(): void
    {
        $first = $this->postJson('/api/auth/demo')->json('user.id');
        $second = $this->postJson('/api/auth/demo')->json('user.id');

        $this->assertNotSame($first, $second);
        $this->assertSame(1, User::find($first)->boards()->count());
        $this->assertSame(1, User::find($second)->boards()->count());
    }

    public function test_demo_accounts_cannot_invite_real_people_or_be_invited(): void
    {
        $real = User::factory()->create();
        $demo = User::find($this->postJson('/api/auth/demo')->json('user.id'));
        $board = $demo->boards()->first();

        $this->actingAs($demo)->postJson("/api/boards/{$board->id}/members", ['email' => $real->email])
            ->assertUnprocessable();

        $own = Board::create(['name' => 'Real', 'owner_id' => $real->id]);
        $own->members()->attach($real->id, ['role' => Board::ROLE_OWNER]);

        $this->actingAs($real)->postJson("/api/boards/{$own->id}/members", ['email' => $demo->email])
            ->assertUnprocessable();
    }

    public function test_nothing_is_mailed_to_a_demo_address(): void
    {
        Mail::raw('hello', fn ($message) => $message->to('demo-x@'.User::DEMO_DOMAIN)->subject('Hi'));
        Mail::raw('hello', fn ($message) => $message->to('person@example.com')->subject('Hi'));

        $this->assertCount(1, Mail::mailer()->getSymfonyTransport()->messages());
    }

    public function test_demo_accounts_are_removed_after_a_day_and_real_ones_are_kept(): void
    {
        $real = User::factory()->create(['created_at' => now()->subDays(3)]);
        $old = $this->postJson('/api/auth/demo')->json('user.id');

        $this->travel(25)->hours();
        $new = $this->postJson('/api/auth/demo')->json('user.id');

        $this->assertNull(User::find($old));
        $this->assertNotNull(User::find($new));
        $this->assertNotNull(User::find($real->id));
        $this->assertSame(3 + 1, User::count());
        $this->assertSame(1, Board::count());
        $this->assertSame(6, Task::count());
    }
}
