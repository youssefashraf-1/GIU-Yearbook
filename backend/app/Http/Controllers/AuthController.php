<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /** POST /api/auth/login  { email, password, remember } */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        // attempt() checks the password and, if it is right, signs the user in:
        // it stores the user id in the SESSION. The second argument is "remember me".
        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            // 422 with a message Angular already knows how to show (err.error.message).
            throw ValidationException::withMessages(['email' => ['Wrong username or password']]);
        }

        // A new session id after login stops "session fixation" attacks.
        $request->session()->regenerate();

        return response()->json($this->payload(Auth::user()));
    }

    /** GET /api/auth/me -> "who am I?". The auth:sanctum middleware answers 401 when nobody is signed in. */
    public function me(Request $request): JsonResponse
    {
        return response()->json($this->payload($request->user()));
    }

    /** POST /api/auth/logout */
    public function logout(Request $request): Response
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate(); // forget the session...
        $request->session()->regenerateToken(); // ...and the old CSRF token

        return response()->noContent();
    }

    /** The JSON the Angular User interface expects. */
    private function payload(User $user): array
    {
        return ['studentId' => $user->student_id, 'name' => $user->name];
    }
}
