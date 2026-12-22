<?php

namespace App\Domain\Auth\Http\Controllers;

use App\Domain\Auth\Services\DemoWorkspace;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class DemoController extends Controller
{
    public function store(DemoWorkspace $demo): JsonResponse
    {
        $user = $demo->create();

        return response()->json([
            'user' => $user->only('id', 'name', 'email'),
            'token' => $user->issueToken(),
            'board_id' => $user->boards()->value('boards.id'),
        ], Response::HTTP_CREATED);
    }
}
