<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class TeamController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['groups' => []]);
    }
}
