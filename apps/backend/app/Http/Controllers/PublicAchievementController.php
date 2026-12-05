<?php

namespace App\Http\Controllers;

use App\Models\Achievement;
use App\Models\AchievementCategory;
use App\Models\AchievementImage;
use Illuminate\Http\JsonResponse;

class PublicAchievementController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = AchievementCategory::where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name']);

        $achievements = Achievement::with(['category', 'images'])
            ->orderByDesc('achievement_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Achievement $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'categoryId' => $a->category_id,
                'category' => $a->category?->name ?? '',
                'description' => $a->description ?? '',
                'competitionName' => $a->competition_name ?? '',
                'achievementDate' => $a->achievement_date?->format('Y-m-d') ?? '',
                'images' => $a->images->map(fn (AchievementImage $img) => [
                    'id' => $img->id,
                    'url' => $img->imageUrl(),
                    'alt' => $img->alt ?: $a->title,
                ])->values()->all(),
            ])
            ->values();

        return response()->json([
            'categories' => $categories,
            'achievements' => $achievements,
        ]);
    }
}
