<?php

use App\Domain\Activity\Http\Controllers\NoticeController;
use Illuminate\Support\Facades\Route;

// Loaded by routes/api.php inside the auth:sanctum group.

Route::get('notifications', [NoticeController::class, 'index']);
Route::post('notifications/read', [NoticeController::class, 'read']);
