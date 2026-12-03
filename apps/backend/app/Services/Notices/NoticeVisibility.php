<?php

namespace App\Services\Notices;

use App\Models\Notice;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class NoticeVisibility
{
    public function displayableQuery(?CarbonInterface $now = null): Builder
    {
        return Notice::query();
    }

    public function latest(?CarbonInterface $now = null): ?Notice
    {
        return $this->displayableQuery($now)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->first();
    }

    /** @return Collection<int, Notice> */
    public function recent(int $limit = 6, ?CarbonInterface $now = null): Collection
    {
        return $this->displayableQuery($now)
            ->with('attachments')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    public function urgent(?CarbonInterface $now = null): ?Notice
    {
        return null;
    }

    /** @return array{notice: ?Notice, redirect: ?Notice} */
    public function findDisplayableSlug(string $slug, ?CarbonInterface $now = null): array
    {
        $notice = is_numeric($slug)
            ? $this->displayableQuery($now)->with('attachments')->find((int) $slug)
            : null;

        return [
            'notice' => $notice,
            'redirect' => null,
        ];
    }
}
