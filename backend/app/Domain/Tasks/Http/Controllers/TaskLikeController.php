<?php

namespace App\Domain\Tasks\Http\Controllers;

use App\Domain\Activity\Services\Notifier;
use App\Domain\Tasks\Events\TaskUpdated;
use App\Domain\Tasks\Models\Task;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskLikeController extends Controller
{
    public function store(Request $request, Task $task, Notifier $notifier): JsonResponse
    {
        $this->authorize('update', $task);

        $like = $task->likes()->firstOrCreate(['user_id' => $request->user()->id]);

        if ($like->wasRecentlyCreated) {
            $notifier->liked($task, $request->user());
        }

        return $this->respond($task);
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        $this->authorize('update', $task);

        $task->likes()->where('user_id', $request->user()->id)->delete();

        return $this->respond($task);
    }

    /** Liking does not touch updated_at, so a popular card doesn't jump the column. */
    private function respond(Task $task): JsonResponse
    {
        broadcast(new TaskUpdated($task->loadCard(), 'updated', $task->board_id))->toOthers();

        return response()->json($task);
    }
}
