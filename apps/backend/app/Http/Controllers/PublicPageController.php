<?php

namespace App\Http\Controllers;

use App\Services\PublicPhotos\PublicPhotoSlots;
use Illuminate\Http\JsonResponse;

class PublicPageController extends Controller
{
    public function __construct(
        private PublicPhotoSlots $publicPhotoSlots,
    ) {}

    public function about(): JsonResponse
    {
        return response()->json([
            'page' => null,
            'revision' => null,
            'featurePhoto' => $this->publicPhotoSlots->resolve('about_feature'),
        ]);
    }

    public function academics(): JsonResponse
    {
        return response()->json([
            'page' => null,
            'revision' => null,
            'featurePhoto' => $this->publicPhotoSlots->resolve('home_learning'),
        ]);
    }
}
