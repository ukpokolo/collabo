<?php

namespace App\Domain\Tasks\Models;

use Illuminate\Database\Eloquent\Model;

class TaskLike extends Model
{
    protected $fillable = ['task_id', 'user_id'];
}
