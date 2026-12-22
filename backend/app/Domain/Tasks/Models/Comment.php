<?php

namespace App\Domain\Tasks\Models;

use App\Domain\Users\Models\User;
use Illuminate\Database\Eloquent\Model;

class Comment extends Model
{
    protected $table = 'task_comments';

    protected $fillable = ['task_id', 'user_id', 'body'];

    public function task()
    {
        return $this->belongsTo(Task::class);
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function likes()
    {
        return $this->hasMany(CommentLike::class);
    }

    /** The API shape. Load `author` and `likes` first. */
    public function present(): array
    {
        return [
            'id' => $this->id,
            'task_id' => $this->task_id,
            'body' => $this->body,
            'author' => ['id' => $this->author->id, 'name' => $this->author->name],
            'liked_by' => $this->likes->pluck('user_id')->values()->all(),
            'edited' => $this->updated_at->gt($this->created_at),
            'created_at' => $this->created_at,
        ];
    }
}
