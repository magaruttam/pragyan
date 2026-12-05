<?php

namespace App\Http\Controllers;

use App\Models\Notice;
use App\Services\Notices\NoticeMarkdown;
use App\Services\Notices\NoticeVisibility;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\HtmlString;

class PublicNoticeController extends Controller
{
    public function __construct(
        private NoticeVisibility $noticeVisibility,
        private NoticeMarkdown $noticeMarkdown,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'notices' => $this->noticeVisibility->displayableQuery()
                ->with('attachments')
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->paginate(12)
                ->withQueryString(),
            'isArchive' => false,
        ]);
    }

    public function archive(): JsonResponse
    {
        return response()->json([
            'notices' => $this->noticeVisibility->displayableQuery()
                ->with('attachments')
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->paginate(30)
                ->withQueryString(),
            'isArchive' => true,
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $result = $this->noticeVisibility->findDisplayableSlug($slug);
        abort_unless($result['notice'] instanceof Notice, 404);
        $notice = $result['notice'];

        return response()->json([
            'notice' => $notice,
            'revision' => null,
            'isLegacy' => true,
            'bodyHtml' => new HtmlString(nl2br(e((string) $notice->content))),
            'metaDescription' => $this->noticeMarkdown->excerpt((string) $notice->content, 160),
        ]);
    }
}
