<?php

namespace App\Domain\Activity\Models;

use App\Domain\Boards\Models\Board;
use App\Domain\Tasks\Models\Task;
use App\Domain\Users\Models\User;
use Illuminate\Database\Eloquent\Model;

/** An in-app notification for one person. */
class Notice extends Model
{
    public const ASSIGNED = 'assigned';

    public const COMMENTED = 'commented';

    public const LIKED = 'liked';

    public const ADDED = 'added';

    protected $fillable = ['user_id', 'actor_id', 'board_id', 'task_id', 'kind', 'excerpt', 'read_at'];

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }

    public function actor()
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    public function board()
    {
        return $this->belongsTo(Board::class);
    }

    public function task()
    {
        return $this->belongsTo(Task::class)->without(['likes']);
    }
}
