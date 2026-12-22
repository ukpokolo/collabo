<?php

namespace App\Domain\Tasks\Models;

use App\Domain\Boards\Models\Board;
use App\Domain\Tasks\Policies\TaskPolicy;
use App\Domain\Users\Models\User;
use Database\Factories\TaskFactory;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[UsePolicy(TaskPolicy::class)]
class Task extends Model
{
    use HasFactory;

    public const STATUS_TODO = 'todo';

    public const STATUS_IN_PROGRESS = 'in_progress';

    public const STATUS_DONE = 'done';

    public const STATUSES = [
        self::STATUS_TODO,
        self::STATUS_IN_PROGRESS,
        self::STATUS_DONE,
    ];

    public const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

    /** Relations every serialised task needs; load these to avoid N+1s. */
    public const CARD_RELATIONS = ['assignee', 'likes'];

    // Factory discovery is namespace-based and does not know about Domain/.
    protected static function newFactory(): TaskFactory
    {
        return TaskFactory::new();
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'title',
        'description',
        'status',
        'assigned_to',
        'priority',
        'due_date',
        'labels',
        'links',
        'checklist',
        'created_by',
    ];

    // Mirrors the column defaults so a freshly created model serialises fully.
    protected $attributes = ['priority' => 'medium'];

    // Clients get the ids of who liked a task, never a "liked by me" flag: the
    // same payload is broadcast to everyone on the board.
    protected $hidden = ['likes'];

    protected $appends = ['liked_by'];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
            'due_date' => 'date:Y-m-d',
            'labels' => 'array',
            'links' => 'array',
            'checklist' => 'array',
        ];
    }

    public function board()
    {
        return $this->belongsTo(Board::class);
    }

    /**
     * The user this task is assigned to.
     */
    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function comments()
    {
        return $this->hasMany(Comment::class);
    }

    public function likes()
    {
        return $this->hasMany(TaskLike::class);
    }

    /** @return array<int, int> */
    public function getLikedByAttribute(): array
    {
        return $this->likes->pluck('user_id')->values()->all();
    }

    /** Load what a serialised task carries: assignee, likes and comment count. */
    public function loadCard(): static
    {
        return $this->load(self::CARD_RELATIONS)->loadCount('comments');
    }

    /**
     * Scope a query to only include tasks with a given status.
     */
    public function scopeStatus($query, string $status)
    {
        return $query->where('status', $status);
    }
}
