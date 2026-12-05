<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Achievement;
use App\Models\AchievementCategory;
use App\Models\AchievementImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AchievementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Achievement::query()->with(['category', 'images']);

        if ($request->filled('category_id')) {
            $query->where('category_id', (int) $request->input('category_id'));
        }

        if ($request->filled('search')) {
            $s = $request->string('search')->toString();
            $query->where(function ($q) use ($s): void {
                $q->where('title', 'like', "%{$s}%")
                    ->orWhere('competition_name', 'like', "%{$s}%")
                    ->orWhere('description', 'like', "%{$s}%");
            });
        }

        $achievements = $query
            ->orderByDesc('achievement_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Achievement $a) => $this->formatAchievement($a));

        $categories = AchievementCategory::where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'is_active']);

        return response()->json([
            'achievements' => $achievements,
            'categories' => $categories,
            'total' => Achievement::count(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateAchievement($request);

        $achievement = Achievement::create([
            'title' => $validated['title'],
            'category_id' => $validated['category_id'],
            'description' => $validated['description'] ?? null,
            'competition_name' => $validated['competition_name'] ?? null,
            'achievement_date' => $validated['achievement_date'] ?? null,
        ]);

        $this->storeUploadedImages($request, $achievement, $validated['image_alts'] ?? []);
        $achievement->load(['category', 'images']);

        return response()->json([
            'achievement' => $this->formatAchievement($achievement),
        ], 201);
    }

    public function update(Request $request, Achievement $achievement): JsonResponse
    {
        $validated = $this->validateAchievement($request);

        $achievement->update([
            'title' => $validated['title'],
            'category_id' => $validated['category_id'],
            'description' => $validated['description'] ?? null,
            'competition_name' => $validated['competition_name'] ?? null,
            'achievement_date' => $validated['achievement_date'] ?? null,
        ]);

        $removeIds = array_map('intval', $validated['removed_image_ids'] ?? []);
        if ($removeIds !== []) {
            $toDelete = $achievement->images()->whereIn('id', $removeIds)->get();
            foreach ($toDelete as $img) {
                $this->deleteStoredImage($img->image_key);
                $img->delete();
            }
        }

        $this->storeUploadedImages($request, $achievement, $validated['image_alts'] ?? []);

        return response()->json([
            'achievement' => $this->formatAchievement($achievement->fresh(['category', 'images'])),
        ]);
    }

    public function destroy(Achievement $achievement): JsonResponse
    {
        $achievement->load('images');
        foreach ($achievement->images as $img) {
            $this->deleteStoredImage($img->image_key);
        }

        $achievement->delete();

        return response()->json(['deleted' => true]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:achievement_categories,name',
        ]);

        $category = AchievementCategory::create([
            'name' => trim($validated['name']),
            'is_active' => true,
        ]);

        return response()->json(['category' => $category], 201);
    }

    private function validateAchievement(Request $request): array
    {
        return $request->validate([
            'title' => 'required|string|max:200',
            'category_id' => 'required|integer|exists:achievement_categories,id',
            'description' => 'nullable|string',
            'competition_name' => 'nullable|string|max:150',
            'achievement_date' => 'nullable|date',
            'images' => 'nullable|array',
            'images.*' => 'image|mimes:jpg,jpeg,png,webp|max:5120',
            'image_alts' => 'nullable|array',
            'image_alts.*' => 'nullable|string|max:255',
            'removed_image_ids' => 'nullable|array',
            'removed_image_ids.*' => 'integer',
        ]);
    }

    /**
     * @param  array<int, ?string>  $alts
     */
    private function storeUploadedImages(Request $request, Achievement $achievement, array $alts): void
    {
        $files = $request->file('images', []);
        if (! is_array($files)) {
            return;
        }

        foreach ($files as $index => $file) {
            if (! $file) {
                continue;
            }

            try {
                $path = $file->store('achievements/images', 'r2');
            } catch (\Throwable $e) {
                throw ValidationException::withMessages([
                    'images' => ['Cloudflare R2 upload failed: '.$e->getMessage()],
                ]);
            }

            if (! $path) {
                throw ValidationException::withMessages([
                    'images' => ['Cloudflare R2 upload failed: storage returned an empty path.'],
                ]);
            }

            AchievementImage::create([
                'achievement_id' => $achievement->id,
                'image_key' => $path,
                'alt' => isset($alts[$index]) && trim((string) $alts[$index]) !== ''
                    ? trim((string) $alts[$index])
                    : $achievement->title,
            ]);
        }
    }

    private function deleteStoredImage(?string $path): void
    {
        $trimmed = trim((string) $path);
        if ($trimmed === '' || str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://') || str_starts_with($trimmed, '/')) {
            return;
        }

        if (Storage::disk('r2')->exists($trimmed)) {
            Storage::disk('r2')->delete($trimmed);
        }
    }

    private function formatAchievement(Achievement $a): array
    {
        return [
            'id' => $a->id,
            'title' => $a->title,
            'categoryId' => $a->category_id,
            'category' => $a->category?->name ?? '',
            'description' => $a->description ?? '',
            'competitionName' => $a->competition_name ?? '',
            'achievementDate' => $a->achievement_date?->format('Y-m-d') ?? '',
            'createdAt' => $a->created_at?->toIso8601String(),
            'images' => $a->images->map(fn (AchievementImage $img) => [
                'id' => $img->id,
                'imageKey' => $img->image_key,
                'url' => $img->imageUrl(),
                'alt' => $img->alt ?? '',
            ])->values()->all(),
        ];
    }
}
