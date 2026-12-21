<?php

use App\Http\Controllers\ClientContactController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::get('user', [UserController::class, 'current'])->middleware('auth:sanctum');
Route::apiResource('users', UserController::class)->middleware('auth:sanctum');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::apiResource('clients', ClientController::class)->withTrashed();
    Route::patch('clients/{client}', [ClientController::class, 'update'])
        ->withTrashed()->name('clients.update.patch');
    Route::post('clients/{client}/restore', [ClientController::class, 'restore'])->withTrashed();
    Route::apiResource('clients.contacts', ClientContactController::class)
        ->only(['index', 'store', 'show', 'update', 'destroy'])
        ->withTrashed();
    Route::patch('clients/{client}/contacts/{contact}', [ClientContactController::class, 'update'])
        ->withTrashed()->name('clients.contacts.update.patch');
});
