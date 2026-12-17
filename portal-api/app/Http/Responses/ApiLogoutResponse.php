<?php

namespace App\Http\Responses;

use Laravel\Fortify\Contracts\LogoutResponse;
use Symfony\Component\HttpFoundation\Response;

class ApiLogoutResponse implements LogoutResponse
{
    public function toResponse($request): Response
    {
        return response()->noContent();
    }
}
