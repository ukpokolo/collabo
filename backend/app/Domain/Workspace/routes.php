<?php

use App\Domain\Workspace\Http\Controllers\WorkspaceController;
use Illuminate\Support\Facades\Route;

// Loaded by routes/api.php inside the auth:sanctum group.

Route::controller(WorkspaceController::class)->group(function () {
    Route::get('my/tasks', 'tasks');
    Route::get('search', 'search');
    Route::get('team', 'team');
});
