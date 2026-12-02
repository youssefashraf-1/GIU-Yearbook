<?php

use App\Http\Controllers\StudentController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->get('/user', fn (Request $request) => $request->user());
Route::apiResource('students', StudentController::class);
Route::post('students/{student}/photo', [StudentController::class, 'uploadPhoto']);
