<?php

use App\Http\Controllers\ClientContactController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::get('user', [UserController::class, 'current'])->middleware('auth:sanctum');
Route::apiResource('users', UserController::class)->middleware('auth:sanctum');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('clients/metadata', [ClientController::class, 'metadata'])->name('clients.metadata');
    Route::apiResource('clients', ClientController::class)->withTrashed();
    Route::post('clients/{client}/restore', [ClientController::class, 'restore'])->withTrashed();
    Route::apiResource('clients.contacts', ClientContactController::class)
        ->only(['index', 'store', 'show', 'update', 'destroy'])
        ->withTrashed();
});
