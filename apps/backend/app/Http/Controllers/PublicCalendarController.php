<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class PublicCalendarController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'events' => [],
            'byDate' => (object) [],
            'upcoming' => [],
        ]);
    }
}
