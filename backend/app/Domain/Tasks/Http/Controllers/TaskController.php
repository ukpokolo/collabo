<?php

namespace App\Domain\Tasks\Http\Controllers;

use App\Domain\Activity\Services\Notifier;
use App\Domain\Boards\Models\Board;
use App\Domain\Tasks\Events\TaskUpdated;
use App\Domain\Tasks\Jobs\NotifyTaskCompleted;
use App\Domain\Tasks\Models\Task;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;
use Laravel\Pennant\Feature;

class TaskController extends Controller
{
    private const DEFAULT_PAGE_SIZE = 100;

    private const MAX_PAGE_SIZE = 200;

    public function index(Request $request, Board $board): JsonResponse
    {
        $this->authorize('view', $board);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'assigned_to' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'in:'.implode(',', Task::STATUSES)],
            'limit' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_PAGE_SIZE],
        ]);

        $page = $board->tasks()
            ->with(Task::CARD_RELATIONS)
            ->withCount('comments')
            ->when($filters['search'] ?? null, function ($query, string $search) {
                // Escape LIKE wildcards with an explicit ESCAPE character:
                // SQLite has no default one, and Postgres LIKE is case-sensitive,
                // so both sides are lowercased for a portable match.
                $term = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($search)).'%';

                $query->where(function ($q) use ($term) {
                    $q->whereRaw("LOWER(title) LIKE ? ESCAPE '!'", [$term])
                        ->orWhereRaw("LOWER(description) LIKE ? ESCAPE '!'", [$term]);
                });
            })
            ->when($filters['assigned_to'] ?? null, function ($query, string $assigned) {
                $values = array_filter(array_map('trim', explode(',', $assigned)), fn ($v) => $v !== '');
                $ids = array_values(array_filter($values, 'is_numeric'));
                $wantsUnassigned = in_array('unassigned', $values, true);

                $query->where(function ($q) use ($ids, $wantsUnassigned) {
                    if ($ids) {
                        $q->orWhereIn('assigned_to', $ids);
                    }
                    if ($wantsUnassigned) {
                        $q->orWhereNull('assigned_to');
                    }
                });
            })
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status))
            // Keyset-paged on the primary key, which never changes: paging on
            // updated_at would let a task edited mid-load jump between pages and
            // be missed. Clients sort by recency themselves.
            ->orderByDesc('id')
            ->cursorPaginate($filters['limit'] ?? self::DEFAULT_PAGE_SIZE);

        return response()->json([
            'data' => $page->items(),
            'next_cursor' => $page->nextCursor()?->encode(),
            'has_more' => $page->hasMorePages(),
        ]);
    }

    public function store(Request $request, Board $board, Notifier $notifier): JsonResponse
    {
        $this->authorize('writeTasks', $board);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            ...$this->detailRules($board),
        ]);

        $validated['status'] = $validated['status'] ?? Task::STATUS_TODO;

        $task = $board->tasks()->create([...$validated, 'created_by' => $request->user()->id]);
        $task->loadCard();

        if ($task->assigned_to) {
            $notifier->assigned($task, $request->user());
        }

        broadcast(new TaskUpdated($task, 'created', $board->id))->toOthers();

        return response()->json($task, Response::HTTP_CREATED);
    }

    public function show(Task $task): JsonResponse
    {
        $this->authorize('view', $task);

        return response()->json($task->loadCard());
    }

    public function update(Request $request, Task $task, Notifier $notifier): JsonResponse
    {
        $this->authorize('update', $task);

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            ...$this->detailRules($task->board),
        ]);

        $wasDone = $task->status === Task::STATUS_DONE;
        $previousAssignee = $task->assigned_to;

        $task->update($validated);
        $task->loadCard();

        if ($task->status === Task::STATUS_DONE && ! $wasDone && Feature::for($request->user())->active('notify-on-complete')) {
            NotifyTaskCompleted::dispatch($task, $request->user()->id);
        }

        if ($task->assigned_to && $task->assigned_to != $previousAssignee) {
            $notifier->assigned($task, $request->user());
        }

        broadcast(new TaskUpdated($task, 'updated', $task->board_id))->toOthers();

        return response()->json($task);
    }

    public function destroy(Task $task): JsonResponse
    {
        $this->authorize('delete', $task);

        $id = $task->id;
        $boardId = $task->board_id;
        $task->delete();

        // The row is gone, so only the id can be broadcast.
        broadcast(new TaskUpdated(['id' => $id], 'deleted', $boardId))->toOthers();

        return response()->json(['message' => 'Task deleted.']);
    }

    /** Everything but the title, which is required on create and optional on update. */
    private function detailRules(Board $board): array
    {
        return [
            'description' => ['nullable', 'string', 'max:10000'],
            'status' => ['sometimes', 'string', 'in:'.implode(',', Task::STATUSES)],
            'assigned_to' => ['nullable', 'integer', $this->boardMember($board)],
            'priority' => ['sometimes', 'string', 'in:'.implode(',', Task::PRIORITIES)],
            'due_date' => ['nullable', 'date_format:Y-m-d'],
            'labels' => ['nullable', 'array', 'max:8'],
            'labels.*' => ['required', 'string', 'max:24', 'distinct'],
            'links' => ['nullable', 'array', 'max:10'],
            // http and https only: a javascript: link would run on click.
            'links.*.url' => ['required', 'string', 'max:2000', 'url:http,https'],
            'links.*.title' => ['nullable', 'string', 'max:120'],
            'checklist' => ['nullable', 'array', 'max:50'],
            'checklist.*.id' => ['required', 'string', 'max:40'],
            'checklist.*.text' => ['required', 'string', 'max:200'],
            'checklist.*.done' => ['required', 'boolean'],
        ];
    }

    /** An assignee must belong to the same board as the task. */
    private function boardMember(Board $board): Exists
    {
        return Rule::exists('board_user', 'user_id')->where('board_id', $board->id);
    }
}
