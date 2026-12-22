<?php

use App\Domain\Tasks\Http\Controllers\CommentController;
use App\Domain\Tasks\Http\Controllers\TaskController;
use App\Domain\Tasks\Http\Controllers\TaskLikeController;
use Illuminate\Support\Facades\Route;

// Loaded by routes/api.php inside the auth:sanctum group.
// List and create hang off a board; show, update and delete address the task
// directly (the board is found through the task).

Route::apiResource('boards.tasks', TaskController::class)->shallow();

Route::get('tasks/{task}/comments', [CommentController::class, 'index']);

Route::middleware('throttle:social')->group(function () {
    Route::post('tasks/{task}/like', [TaskLikeController::class, 'store']);
    Route::delete('tasks/{task}/like', [TaskLikeController::class, 'destroy']);

    Route::controller(CommentController::class)->group(function () {
        Route::post('tasks/{task}/comments', 'store');
        Route::put('comments/{comment}', 'update');
        Route::delete('comments/{comment}', 'destroy');
        Route::post('comments/{comment}/like', 'like');
        Route::delete('comments/{comment}/like', 'unlike');
    });
});
