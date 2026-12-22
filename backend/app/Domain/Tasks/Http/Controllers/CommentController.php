<?php

namespace App\Domain\Tasks\Http\Controllers;

use App\Domain\Activity\Services\Notifier;
use App\Domain\Tasks\Events\TaskUpdated;
use App\Domain\Tasks\Models\Comment;
use App\Domain\Tasks\Models\Task;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * Comments on a task. Reading needs board access; writing needs a role that can
 * edit tasks, so viewers stay read-only. Every change re-broadcasts the task,
 * which is what tells other screens to refresh the thread and the count.
 */
class CommentController extends Controller
{
    public function index(Task $task): JsonResponse
    {
        $this->authorize('view', $task);

        $comments = $task->comments()->with(['author:id,name', 'likes'])->orderBy('id')->limit(500)->get();

        return response()->json($comments->map->present());
    }

    public function store(Request $request, Task $task, Notifier $notifier): JsonResponse
    {
        $this->authorize('update', $task);

        $validated = $request->validate(['body' => ['required', 'string', 'max:5000']]);

        $comment = $task->comments()->create([
            'user_id' => $request->user()->id,
            'body' => $validated['body'],
        ]);

        $notifier->commented($comment, $request->user());
        $this->touchBoard($task);

        return response()->json($comment->load(['author:id,name', 'likes'])->present(), Response::HTTP_CREATED);
    }

    public function update(Request $request, Comment $comment): JsonResponse
    {
        $this->authorize('update', $comment->task);
        abort_unless($comment->user_id === $request->user()->id, 403, 'You can only edit your own comments.');

        $validated = $request->validate(['body' => ['required', 'string', 'max:5000']]);
        $comment->update($validated);
        $this->touchBoard($comment->task);

        return response()->json($comment->load(['author:id,name', 'likes'])->present());
    }

    public function destroy(Request $request, Comment $comment): JsonResponse
    {
        $task = $comment->task;
        $this->authorize('update', $task);

        abort_unless(
            $comment->user_id === $request->user()->id || $request->user()->can('update', $task->board),
            403,
            'Only the author or the board owner can delete this comment.',
        );

        $comment->delete();
        $this->touchBoard($task);

        return response()->json(['message' => 'Comment deleted.']);
    }

    public function like(Request $request, Comment $comment): JsonResponse
    {
        $this->authorize('update', $comment->task);

        $comment->likes()->firstOrCreate(['user_id' => $request->user()->id]);
        $this->touchBoard($comment->task);

        return response()->json($comment->load(['author:id,name', 'likes'])->present());
    }

    public function unlike(Request $request, Comment $comment): JsonResponse
    {
        $this->authorize('update', $comment->task);

        $comment->likes()->where('user_id', $request->user()->id)->delete();
        $this->touchBoard($comment->task);

        return response()->json($comment->load(['author:id,name', 'likes'])->present());
    }

    private function touchBoard(Task $task): void
    {
        broadcast(new TaskUpdated($task, 'updated', $task->board_id))->toOthers();
    }
}
