<?php

namespace Tests\Feature\Tasks;

use App\Domain\Activity\Models\Notice;
use App\Domain\Boards\Models\Board;
use App\Domain\Tasks\Events\TaskUpdated;
use App\Domain\Tasks\Models\Task;
use App\Domain\Users\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CollaborationTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $member;

    private User $viewer;

    private User $stranger;

    private Board $board;

    protected function setUp(): void
    {
        parent::setUp();
        Event::fake([TaskUpdated::class]);

        [$this->owner, $this->member, $this->viewer, $this->stranger] = User::factory()->count(4)->create();
        $this->board = Board::factory()->create(['owner_id' => $this->owner->id]);
        $this->board->members()->attach([
            $this->owner->id => ['role' => 'owner'],
            $this->member->id => ['role' => 'member'],
            $this->viewer->id => ['role' => 'viewer'],
        ]);
    }

    private function as(User $user): static
    {
        Sanctum::actingAs($user);

        return $this;
    }

    private function task(array $attributes = []): Task
    {
        return $this->board->tasks()->create(['title' => 'Ship it', 'status' => 'todo', ...$attributes]);
    }

    public function test_a_task_can_be_created_with_all_its_details(): void
    {
        $this->as($this->owner)->postJson("/api/boards/{$this->board->id}/tasks", [
            'title' => 'Launch page',
            'priority' => 'urgent',
            'due_date' => '2027-01-08',
            'labels' => ['design', 'web'],
            'links' => [['url' => 'https://example.com/brief', 'title' => 'Brief']],
            'checklist' => [['id' => 'a', 'text' => 'Hero', 'done' => false]],
            'assigned_to' => $this->member->id,
        ])
            ->assertCreated()
            ->assertJsonPath('priority', 'urgent')
            ->assertJsonPath('due_date', '2027-01-08')
            ->assertJsonPath('labels', ['design', 'web'])
            ->assertJsonPath('links.0.url', 'https://example.com/brief')
            ->assertJsonPath('checklist.0.text', 'Hero')
            ->assertJsonPath('created_by', $this->owner->id)
            ->assertJsonPath('liked_by', [])
            ->assertJsonPath('comments_count', 0);

        $this->assertDatabaseHas('notices', ['user_id' => $this->member->id, 'kind' => 'assigned']);
    }

    public function test_only_web_links_are_accepted(): void
    {
        foreach (['javascript:alert(1)', 'data:text/html,hi', 'ftp://x.test/a', 'not a url'] as $url) {
            $this->as($this->owner)->putJson('/api/tasks/'.$this->task()->id, ['links' => [['url' => $url]]])
                ->assertUnprocessable()->assertJsonValidationErrorFor('links.0.url');
        }
    }

    public function test_editing_one_field_keeps_the_others(): void
    {
        $task = $this->task(['priority' => 'high', 'labels' => ['a'], 'due_date' => '2027-02-01']);

        $this->as($this->member)->putJson("/api/tasks/{$task->id}", ['title' => 'Renamed'])
            ->assertOk()
            ->assertJsonPath('priority', 'high')
            ->assertJsonPath('labels', ['a'])
            ->assertJsonPath('due_date', '2027-02-01');
    }

    public function test_likes_toggle_once_per_person_and_notify_once(): void
    {
        $task = $this->task(['created_by' => $this->owner->id]);

        $this->as($this->member)->postJson("/api/tasks/{$task->id}/like")->assertOk()
            ->assertJsonPath('liked_by', [$this->member->id]);
        $this->as($this->member)->postJson("/api/tasks/{$task->id}/like")->assertOk()
            ->assertJsonPath('liked_by', [$this->member->id]);
        $this->as($this->member)->deleteJson("/api/tasks/{$task->id}/like")->assertOk()
            ->assertJsonPath('liked_by', []);
        $this->as($this->member)->postJson("/api/tasks/{$task->id}/like")->assertOk();

        $this->assertSame(1, Notice::where('kind', 'liked')->count());
        Event::assertDispatched(TaskUpdated::class);
    }

    public function test_viewers_and_strangers_cannot_like_or_comment(): void
    {
        $task = $this->task();

        $this->as($this->viewer)->postJson("/api/tasks/{$task->id}/like")->assertForbidden();
        $this->as($this->viewer)->postJson("/api/tasks/{$task->id}/comments", ['body' => 'hi'])->assertForbidden();
        $this->as($this->viewer)->getJson("/api/tasks/{$task->id}/comments")->assertOk();

        $this->as($this->stranger)->postJson("/api/tasks/{$task->id}/like")->assertNotFound();
        $this->as($this->stranger)->getJson("/api/tasks/{$task->id}/comments")->assertNotFound();
        $this->as($this->stranger)->postJson("/api/tasks/{$task->id}/comments", ['body' => 'hi'])->assertNotFound();
    }

    public function test_comments_can_be_added_edited_liked_and_deleted(): void
    {
        $task = $this->task(['assigned_to' => $this->owner->id]);

        $id = $this->as($this->member)->postJson("/api/tasks/{$task->id}/comments", ['body' => 'Looks good'])
            ->assertCreated()->assertJsonPath('author.id', $this->member->id)->json('id');

        $this->assertDatabaseHas('notices', ['user_id' => $this->owner->id, 'kind' => 'commented']);
        $this->as($this->owner)->getJson("/api/tasks/{$task->id}")->assertJsonPath('comments_count', 1);

        // Someone else cannot rewrite it, even the board owner.
        $this->as($this->owner)->putJson("/api/comments/{$id}", ['body' => 'x'])->assertForbidden();
        $this->as($this->stranger)->putJson("/api/comments/{$id}", ['body' => 'x'])->assertNotFound();

        $this->travel(1)->minutes();
        $this->as($this->member)->putJson("/api/comments/{$id}", ['body' => 'Looks great'])
            ->assertOk()->assertJsonPath('edited', true);

        $this->as($this->owner)->postJson("/api/comments/{$id}/like")
            ->assertOk()->assertJsonPath('liked_by', [$this->owner->id]);

        // The board owner may moderate.
        $this->as($this->owner)->deleteJson("/api/comments/{$id}")->assertOk();
        $this->assertDatabaseCount('task_comments', 0);
        $this->assertDatabaseCount('comment_likes', 0);
    }

    public function test_cross_board_views_show_only_your_boards(): void
    {
        $this->task(['title' => 'Mine to do', 'assigned_to' => $this->member->id, 'due_date' => '2027-01-10']);
        $other = Board::factory()->create(['name' => 'Secret', 'owner_id' => $this->stranger->id]);
        $other->members()->attach($this->stranger->id, ['role' => 'owner']);
        $other->tasks()->create(['title' => 'Mine secret', 'status' => 'todo']);

        $this->as($this->member)->getJson('/api/my/tasks')->assertOk()->assertJsonCount(1)
            ->assertJsonPath('0.board.id', $this->board->id);
        $this->as($this->member)->getJson('/api/my/tasks?scope=assigned&due_from=2027-01-10&due_to=2027-01-10')
            ->assertJsonCount(1);
        $this->as($this->member)->getJson('/api/my/tasks?due_from=2027-01-11')->assertJsonCount(0);

        $this->as($this->member)->getJson('/api/search?q=mine')->assertOk()->assertJsonCount(1, 'tasks');
        $this->as($this->member)->getJson('/api/search?q=secret')->assertJsonCount(0, 'boards');

        $team = $this->as($this->member)->getJson('/api/team')->assertOk()->json();
        $this->assertNotContains($this->stranger->id, array_column($team, 'id'));
        $this->assertCount(3, $team);
        $this->assertSame(1, collect($team)->firstWhere('id', $this->member->id)['open_tasks']);
    }

    public function test_cross_board_task_list_does_not_query_per_task(): void
    {
        $count = function (): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $this->as($this->member)->getJson('/api/my/tasks')->assertOk();

            return count(DB::getQueryLog());
        };

        $this->task(['assigned_to' => $this->owner->id]);
        $one = $count();

        foreach (range(1, 5) as $i) {
            $this->task(['assigned_to' => $this->member->id])->likes()->create(['user_id' => $this->owner->id]);
        }

        $this->assertSame($one, $count());
    }

    public function test_leaving_a_board_hides_its_notifications(): void
    {
        $this->as($this->owner)->postJson("/api/boards/{$this->board->id}/tasks", [
            'title' => 'Private plan', 'assigned_to' => $this->member->id,
        ])->assertCreated();

        $this->as($this->member)->getJson('/api/notifications')->assertJsonPath('unread', 1)
            ->assertJsonPath('data.0.task.title', 'Private plan');

        $this->as($this->member)->postJson('/api/notifications/read')->assertOk();
        $this->as($this->member)->getJson('/api/notifications')->assertJsonPath('unread', 0);

        $this->board->members()->detach($this->member->id);
        $this->as($this->member)->getJson('/api/notifications')->assertJsonCount(0, 'data');
    }

    public function test_being_added_to_a_board_notifies_you(): void
    {
        $this->as($this->owner)->postJson("/api/boards/{$this->board->id}/members", ['email' => $this->stranger->email])
            ->assertCreated();

        $this->assertDatabaseHas('notices', ['user_id' => $this->stranger->id, 'kind' => 'added']);
    }

    public function test_account_name_and_password_can_be_changed(): void
    {
        $user = User::factory()->create(['password' => 'old-password-1']);
        $keep = $user->createToken('this')->plainTextToken;
        $user->createToken('other');

        $this->withToken($keep)->putJson('/api/account', ['name' => 'New Name'])
            ->assertOk()->assertJsonPath('name', 'New Name');

        $this->withToken($keep)->putJson('/api/account/password', [
            'current_password' => 'wrong', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1',
        ])->assertUnprocessable();

        $this->withToken($keep)->putJson('/api/account/password', [
            'current_password' => 'old-password-1', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1',
        ])->assertOk();

        $this->assertSame(1, $user->tokens()->count());
    }
}
