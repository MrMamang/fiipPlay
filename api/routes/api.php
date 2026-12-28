<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CreatorStudioController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\RatingController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{media}', [MediaController::class, 'show']);

// Protected routes (authentication required)
Route::middleware('auth:api')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/{user}', [UserController::class, 'show']);
    Route::post('/users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::delete('/users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);

    Route::apiResource('ratings', RatingController::class);
});

// Creator-only routes (authentication + role authorization)
Route::middleware(['auth:api', 'role:creator'])->group(function () {
    Route::post('/media', [MediaController::class, 'store']);
    Route::match(['put', 'patch'], '/media/{media}', [MediaController::class, 'update']);
    Route::delete('/media/{media}', [MediaController::class, 'destroy']);

    Route::apiResource('creator/media', CreatorStudioController::class)->parameters([
        'media' => 'media',
    ]);
});
