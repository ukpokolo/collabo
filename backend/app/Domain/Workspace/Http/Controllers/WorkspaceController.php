<?php

namespace App\Domain\Workspace\Http\Controllers;

use App\Domain\Boards\Models\Board;
use App\Domain\Tasks\Models\Task;
use App\Domain\Users\Models\User;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Views that cut across boards: my tasks, the calendar, search and team.
 * Everything here starts from the boards the signed-in user belongs to, which
 * is the whole of the access control, so keep it that way.
 */
class WorkspaceController extends Controller
{
    private const LIMIT = 500;

    public function tasks(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'scope' => ['nullable', 'in:assigned,all'],
            'due_from' => ['nullable', 'date_format:Y-m-d'],
            'due_to' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $user = $request->user();

        $tasks = $this->visibleTasks($user)
            ->when(($filters['scope'] ?? 'all') === 'assigned', fn ($q) => $q->where('assigned_to', $user->id))
            ->when($filters['due_from'] ?? null, fn ($q, $date) => $q->whereDate('due_date', '>=', $date))
            ->when($filters['due_to'] ?? null, fn ($q, $date) => $q->whereDate('due_date', '<=', $date))
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->limit(self::LIMIT)
            ->get();

        return response()->json($tasks);
    }

    public function search(Request $request): JsonResponse
    {
        $data = $request->validate(['q' => ['required', 'string', 'max:100']]);

        // Escaped the same way as the board search; see TaskController::index.
        $term = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($data['q'])).'%';
        $user = $request->user();

        return response()->json([
            'tasks' => $this->visibleTasks($user)
                ->where(fn ($q) => $q->whereRaw("LOWER(title) LIKE ? ESCAPE '!'", [$term])
                    ->orWhereRaw("LOWER(description) LIKE ? ESCAPE '!'", [$term]))
                ->orderByDesc('updated_at')
                ->limit(8)
                ->get(),
            'boards' => $user->boards()
                ->whereRaw("LOWER(name) LIKE ? ESCAPE '!'", [$term])
                ->orderBy('boards.name')
                ->limit(5)
                ->get()
                ->map(fn (Board $board) => ['id' => $board->id, 'name' => $board->name]),
        ]);
    }

    /** People who share at least one board with you, and only the shared boards. */
    public function team(Request $request): JsonResponse
    {
        $boardIds = $request->user()->boards()->pluck('boards.id');

        $people = User::query()
            ->whereHas('boards', fn ($q) => $q->whereIn('boards.id', $boardIds))
            ->with(['boards' => fn ($q) => $q->whereIn('boards.id', $boardIds)->orderBy('boards.name')])
            ->orderBy('name')
            ->get();

        $open = Task::query()
            ->whereIn('board_id', $boardIds)
            ->where('status', '!=', Task::STATUS_DONE)
            ->whereNotNull('assigned_to')
            ->selectRaw('assigned_to, count(*) as total')
            ->groupBy('assigned_to')
            ->pluck('total', 'assigned_to');

        return response()->json($people->map(fn (User $person) => [
            'id' => $person->id,
            'name' => $person->name,
            'email' => $person->email,
            'open_tasks' => (int) ($open[$person->id] ?? 0),
            'boards' => $person->boards->map(fn (Board $board) => [
                'id' => $board->id,
                'name' => $board->name,
                'role' => $board->pivot->role,
            ]),
        ]));
    }

    private function visibleTasks(User $user)
    {
        return Task::query()
            ->whereIn('board_id', $user->boards()->select('boards.id'))
            ->with([...Task::CARD_RELATIONS, 'board:id,name'])
            ->withCount('comments');
    }
}
