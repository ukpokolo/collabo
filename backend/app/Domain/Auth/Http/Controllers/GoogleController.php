<?php

namespace App\Domain\Auth\Http\Controllers;

use App\Domain\Auth\Services\GoogleAccount;
use App\Domain\Auth\Services\GoogleIdToken;
use App\Http\Controllers\Controller;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

class GoogleController extends Controller
{
    /** The website asks this whether to show the button, and with which ID. */
    public function show(): JsonResponse
    {
        return response()->json(['client_id' => config('services.google.client_id') ?: null]);
    }

    public function store(Request $request, GoogleIdToken $tokens, GoogleAccount $accounts): JsonResponse
    {
        $clientId = config('services.google.client_id');
        abort_unless((bool) $clientId, Response::HTTP_NOT_FOUND);

        $data = $request->validate(['credential' => ['required', 'string', 'max:4096']]);

        try {
            $claims = $tokens->verify($data['credential'], $clientId);
        } catch (ConnectionException|RequestException $e) {
            report($e);

            return response()->json([
                'message' => "We couldn't reach Google just now. Please try again in a moment.",
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        if ($claims === null) {
            throw ValidationException::withMessages([
                'credential' => 'Google sign-in failed. Please try again.',
            ]);
        }

        $user = $accounts->resolve($claims);

        return response()->json([
            'user' => $user->only('id', 'name', 'email'),
            'token' => $user->issueToken(),
        ]);
    }
}
