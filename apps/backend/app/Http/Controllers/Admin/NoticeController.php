<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Notice;
use App\Models\NoticeAttachment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class NoticeController extends Controller
{
    public function index(): JsonResponse
    {
        $notices = Notice::query()
            ->with('attachments')
            ->latest('updated_at')
            ->get()
            ->map(fn (Notice $n) => $this->formatNotice($n));

        return response()->json(['notices' => $notices]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateNotice($request);

        $notice = Notice::create([
            'title' => $validated['title'],
            'content' => (string) ($validated['content'] ?? ''),
            'created_by' => $request->user()?->teacher?->id,
        ]);

        $this->storeUploadedAttachments($request, $notice);

        return response()->json([
            'notice' => $this->formatNotice($notice->fresh('attachments')),
        ], 201);
    }

    public function update(Request $request, Notice $notice): JsonResponse
    {
        $validated = $this->validateNotice($request);

        $removeIds = $validated['remove_attachment_ids'] ?? [];
        if (is_array($removeIds) && count($removeIds) > 0) {
            $toDelete = $notice->attachments()->whereIn('id', $removeIds)->get();
            foreach ($toDelete as $att) {
                $this->deleteStoredFile($att->file_path);
                $att->delete();
            }
        }

        $this->storeUploadedAttachments($request, $notice);

        $notice->update([
            'title' => $validated['title'],
            'content' => (string) ($validated['content'] ?? ''),
        ]);

        return response()->json([
            'notice' => $this->formatNotice($notice->fresh('attachments')),
        ]);
    }

    public function destroy(Notice $notice): JsonResponse
    {
        foreach ($notice->attachments as $att) {
            $this->deleteStoredFile($att->file_path);
        }
        $notice->delete();

        return response()->json(['deleted' => true]);
    }

    private function validateNotice(Request $request): array
    {
        return $request->validate([
            'title' => 'required|string|max:180',
            'content' => 'nullable|string|max:30000',
            'remove_attachment_ids' => 'nullable|array',
            'remove_attachment_ids.*' => 'integer',
            'attachments' => 'nullable|array',
            'attachments.*' => 'file|mimes:pdf,jpg,jpeg,png,webp,doc,docx|max:10240',
        ]);
    }

    private function storeUploadedAttachments(Request $request, Notice $notice): void
    {
        $files = $request->file('attachments', []);
        if (! is_array($files)) {
            return;
        }

        foreach ($files as $file) {
            if (! $file) {
                continue;
            }

            try {
                $path = $file->store('notices/files', 'r2');
            } catch (\Throwable $e) {
                throw ValidationException::withMessages([
                    'attachments' => ['Notice file upload failed: '.$e->getMessage()],
                ]);
            }

            if (! $path) {
                throw ValidationException::withMessages([
                    'attachments' => ['Notice file upload failed: storage returned an empty path.'],
                ]);
            }

            NoticeAttachment::create([
                'notice_id' => $notice->id,
                'file_path' => $path,
                'file_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getClientMimeType(),
                'file_size' => $file->getSize(),
            ]);
        }
    }

    private function deleteStoredFile(?string $path): void
    {
        $trimmed = trim((string) $path);
        if ($trimmed === '' || str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://') || str_starts_with($trimmed, '/')) {
            return;
        }

        if (Storage::disk('r2')->exists($trimmed)) {
            Storage::disk('r2')->delete($trimmed);
        }
    }

    private function formatNotice(Notice $n): array
    {
        $attachments = $n->attachments->map(fn (NoticeAttachment $att) => [
            'id' => $att->id,
            'url' => $att->url,
            'name' => $att->file_name,
            'mimeType' => $att->mime_type,
            'size' => $att->file_size,
        ])->values()->all();

        $firstAttachment = $attachments[0] ?? null;

        return [
            'id' => $n->id,
            'title' => $n->title ?? 'Untitled notice',
            'content' => $n->content ?? '',
            'createdBy' => $n->created_by,
            'attachments' => $attachments,
            'attachmentUrl' => $firstAttachment['url'] ?? null,
            'attachmentName' => $firstAttachment['name'] ?? null,
            'createdAt' => optional($n->created_at)->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => optional($n->updated_at)->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
