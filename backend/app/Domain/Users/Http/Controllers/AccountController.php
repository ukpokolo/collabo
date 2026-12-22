<?php

namespace App\Domain\Users\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;

class AccountController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'min:2', 'max:255']]);

        $request->user()->update(['name' => trim($data['name'])]);

        return response()->json($request->user());
    }

    public function password(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string', 'current_password'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)->max(72)->letters()->numbers()],
        ]);

        $user = $request->user();
        $user->update(['password' => $data['password']]);

        // Anyone else holding a token for this account is signed out.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Password changed. Other devices have been signed out.']);
    }
}
