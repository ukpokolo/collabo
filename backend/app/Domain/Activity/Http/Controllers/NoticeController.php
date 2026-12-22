<?php

namespace App\Domain\Activity\Http\Controllers;

use App\Domain\Activity\Models\Notice;
use App\Domain\Users\Models\User;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NoticeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = $this->visibleTo($request->user());

        $notices = (clone $query)
            ->with(['actor:id,name', 'board:id,name', 'task:id,title'])
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        return response()->json([
            'data' => $notices->map(fn (Notice $notice) => [
                'id' => $notice->id,
                'kind' => $notice->kind,
                'excerpt' => $notice->excerpt,
                'actor' => ['id' => $notice->actor->id, 'name' => $notice->actor->name],
                'board' => ['id' => $notice->board->id, 'name' => $notice->board->name],
                'task' => $notice->task ? ['id' => $notice->task->id, 'title' => $notice->task->title] : null,
                'read' => $notice->read_at !== null,
                'created_at' => $notice->created_at,
            ]),
            'unread' => (clone $query)->whereNull('read_at')->count(),
        ]);
    }

    /** Mark some notices read, or all of them when no ids are sent. */
    public function read(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['sometimes', 'array', 'max:100'],
            'ids.*' => ['integer'],
        ]);

        $this->visibleTo($request->user())
            ->whereNull('read_at')
            ->when(isset($validated['ids']), fn ($q) => $q->whereIn('id', $validated['ids']))
            ->update(['read_at' => now()]);

        return response()->json(['message' => 'Marked as read.']);
    }

    /**
     * Only this user's notices, and only from boards they are still on, so
     * leaving a board also takes its task titles out of the list.
     */
    private function visibleTo(User $user)
    {
        return Notice::query()
            ->where('user_id', $user->id)
            ->whereIn('board_id', $user->boards()->select('boards.id'));
    }
}
