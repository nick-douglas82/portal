<?php

namespace App\Http\Responses;

use Laravel\Fortify\Contracts\LoginResponse;
use Symfony\Component\HttpFoundation\Response;

class ApiLoginResponse implements LoginResponse
{
    public function toResponse($request): Response
    {
        return response()->json([
            'two_factor' => false,
        ]);
    }
}
