<?php

use App\Domain\Users\Http\Controllers\AccountController;
use Illuminate\Support\Facades\Route;

// Loaded by routes/api.php inside the auth:sanctum group.

Route::put('account', [AccountController::class, 'update']);
Route::put('account/password', [AccountController::class, 'password'])->middleware('throttle:account');
