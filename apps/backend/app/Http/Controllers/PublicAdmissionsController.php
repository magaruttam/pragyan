<?php

namespace App\Http\Controllers;

use App\Services\PublicPhotos\PublicPhotoSlots;
use App\Support\SiteIdentity;
use Illuminate\Http\JsonResponse;

class PublicAdmissionsController extends Controller
{
    public function __construct(
        private PublicPhotoSlots $publicPhotoSlots,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'identity' => SiteIdentity::publicProfile(),
            'cycle' => null,
            'heroPhoto' => $this->publicPhotoSlots->resolve('admissions_hero'),
        ]);
    }
}
