<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\StudentController;
use Illuminate\Support\Facades\Route;

// STEP 1: Authentication. Only login is open to everybody.
Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

// STEP 2: READING students stays public: the directory is for everybody.
Route::apiResource('students', StudentController::class)->only(['index', 'show']);

// STEP 3: CHANGING students needs a signed-in user. Without a session
// these routes answer 401 before the controller even runs.
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('students', StudentController::class)->except(['index', 'show']);
    Route::post('students/{student}/photo', [StudentController::class, 'uploadPhoto']);
});
