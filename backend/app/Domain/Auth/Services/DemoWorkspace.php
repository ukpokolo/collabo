<?php

namespace App\Domain\Auth\Services;

use App\Domain\Boards\Models\Board;
use App\Domain\Boards\Services\BoardService;
use App\Domain\Tasks\Models\Comment;
use App\Domain\Tasks\Models\Task;
use App\Domain\Users\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * A throwaway account with its own sample board, so someone can try Collabo
 * without signing up. Each visitor gets a separate one, deleted after a day.
 */
class DemoWorkspace
{
    public const LIFETIME_HOURS = 24;

    /** Old accounts cleared per new demo, so no single request does too much. */
    private const PRUNE_BATCH = 30;

    public function __construct(private readonly BoardService $boards) {}

    public function create(): User
    {
        $this->prune();

        return DB::transaction(function () {
            // Nobody signs in with these, so one unguessable hash will do for all three.
            $password = Hash::make(Str::random(48));

            $visitor = $this->user('Demo Visitor', $password);
            $amara = $this->user('Amara Okafor', $password);
            $tunde = $this->user('Tunde Bello', $password);

            $board = $this->boards->createFor($visitor, 'Product launch');
            $board->members()->attach([
                $amara->id => ['role' => Board::ROLE_MEMBER],
                $tunde->id => ['role' => Board::ROLE_MEMBER],
            ]);

            $this->seed($board, $visitor, $amara, $tunde);

            return $visitor;
        });
    }

    public function prune(): void
    {
        $expired = User::query()
            ->where('email', 'like', '%@'.User::DEMO_DOMAIN)
            ->where('created_at', '<', now()->subHours(self::LIFETIME_HOURS))
            ->orderBy('id')
            ->limit(self::PRUNE_BATCH)
            ->get();

        if ($expired->isEmpty()) {
            return;
        }

        DB::transaction(function () use ($expired) {
            // Boards first: owners can't be deleted while they still own one.
            // Tasks, comments, likes and notices go with the board.
            Board::whereIn('owner_id', $expired->pluck('id'))->delete();

            foreach ($expired as $user) {
                $user->tokens()->delete();
                $user->delete();
            }
        });
    }

    private function user(string $name, string $password): User
    {
        $user = new User([
            'name' => $name,
            'email' => Str::slug($name, '.').'.'.Str::lower(Str::random(10)).'@'.User::DEMO_DOMAIN,
            'password' => $password,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function seed(Board $board, User $visitor, User $amara, User $tunde): void
    {
        $tasks = [
            ['Write the launch announcement', Task::STATUS_TODO, $visitor, 'high', 3, ['Marketing']],
            ['Record a two-minute product tour', Task::STATUS_TODO, $amara, 'medium', 6, ['Marketing']],
            ['Fix sign-up form on small screens', Task::STATUS_IN_PROGRESS, $tunde, 'urgent', 1, ['Bug']],
            ['Draft the pricing page', Task::STATUS_IN_PROGRESS, $visitor, 'medium', 4, ['Design']],
            ['Set up error monitoring', Task::STATUS_DONE, $tunde, 'low', -2, ['Backend']],
            ['Interview five early users', Task::STATUS_DONE, $amara, 'medium', -5, ['Research']],
        ];

        $created = [];

        foreach ($tasks as [$title, $status, $assignee, $priority, $days, $labels]) {
            $created[] = $board->tasks()->create([
                'title' => $title,
                'status' => $status,
                'assigned_to' => $assignee->id,
                'priority' => $priority,
                'due_date' => now()->addDays($days)->toDateString(),
                'labels' => $labels,
                'created_by' => $visitor->id,
            ]);
        }

        $created[0]->update([
            'description' => 'Open this page in a second tab, then move a card in one of them. The other updates on its own.',
            'checklist' => [
                ['id' => 'demo-1', 'text' => 'Outline the three main points', 'done' => true],
                ['id' => 'demo-2', 'text' => 'Get a quote from a beta user', 'done' => false],
                ['id' => 'demo-3', 'text' => 'Schedule the post', 'done' => false],
            ],
        ]);

        Comment::create(['task_id' => $created[0]->id, 'user_id' => $amara->id, 'body' => 'I can review the draft once it is ready.']);
        Comment::create(['task_id' => $created[2]->id, 'user_id' => $tunde->id, 'body' => 'Reproduced it at 320px wide. Fix is in progress.']);
        $created[2]->likes()->create(['user_id' => $amara->id]);
    }
}
