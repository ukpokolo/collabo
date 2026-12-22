<?php

namespace App\Domain\Activity\Services;

use App\Domain\Activity\Models\Notice;
use App\Domain\Boards\Models\Board;
use App\Domain\Tasks\Models\Comment;
use App\Domain\Tasks\Models\Task;
use App\Domain\Users\Models\User;
use Illuminate\Support\Str;

class Notifier
{
    public function assigned(Task $task, User $actor): void
    {
        $this->send([$task->assigned_to], $actor, $task, Notice::ASSIGNED);
    }

    /** The assignee, the creator and everyone already in the thread. */
    public function commented(Comment $comment, User $actor): void
    {
        $task = $comment->task;
        $thread = $task->comments()->distinct()->pluck('user_id')->all();

        $this->send(
            [$task->assigned_to, $task->created_by, ...$thread],
            $actor,
            $task,
            Notice::COMMENTED,
            Str::limit($comment->body, 140),
        );
    }

    public function liked(Task $task, User $actor): void
    {
        // Like, unlike, like again should not stack up notifications.
        $already = Notice::where('task_id', $task->id)
            ->where('actor_id', $actor->id)
            ->where('kind', Notice::LIKED)
            ->pluck('user_id')
            ->all();

        $this->send(
            array_diff(array_filter([$task->assigned_to, $task->created_by]), $already),
            $actor,
            $task,
            Notice::LIKED,
        );
    }

    public function addedToBoard(Board $board, User $member, User $actor): void
    {
        if ($member->id === $actor->id) {
            return;
        }

        Notice::create([
            'user_id' => $member->id,
            'actor_id' => $actor->id,
            'board_id' => $board->id,
            'kind' => Notice::ADDED,
        ]);
    }

    /**
     * Never notifies the actor, or anyone who is no longer on the board.
     *
     * @param  array<int, int|null>  $userIds
     */
    private function send(array $userIds, User $actor, Task $task, string $kind, ?string $excerpt = null): void
    {
        $userIds = array_diff(array_unique(array_filter($userIds)), [$actor->id]);

        if (! $userIds) {
            return;
        }

        $members = $task->board->members()->whereIn('users.id', $userIds)->pluck('users.id');

        foreach ($members as $userId) {
            Notice::create([
                'user_id' => $userId,
                'actor_id' => $actor->id,
                'board_id' => $task->board_id,
                'task_id' => $task->id,
                'kind' => $kind,
                'excerpt' => $excerpt,
            ]);
        }
    }
}
