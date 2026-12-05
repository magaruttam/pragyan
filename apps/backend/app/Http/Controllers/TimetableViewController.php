<?php

namespace App\Http\Controllers;

use App\Models\Room;
use App\Models\Section;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\Timetable;
use App\Models\User;
use App\Services\Timetable\TimetableService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Read-only timetable views for admins, teachers and students.
 *
 * Access rules (enforced here, not in the UI):
 * - student: only their own section, only the published timetable.
 * - teacher: their own teacher view or any section (read-only), only the published timetable.
 * - admin:   any section or teacher, any timetable version (including drafts).
 */
class TimetableViewController extends Controller
{
    public function __construct(private TimetableService $timetables) {}

    /**
     * GET /api/timetable?sectionId= | ?teacherId= [&timetableId=]
     */
    public function show(Request $request): JsonResponse
    {
        $validated = $this->validateFilter($request);
        $timetable = $this->resolveTimetable($request->user(), $validated['timetableId'] ?? null);
        [$section, $teacher] = $this->resolveScope($request->user(), $validated);

        $payload = $section
            ? $this->timetables->sectionView($timetable, $section)
            : $this->timetables->teacherView($timetable, $teacher);

        return response()->json($payload);
    }

    /**
     * GET /api/timetable/today — the current user's schedule for today (admins pass sectionId/teacherId).
     */
    public function today(Request $request): JsonResponse
    {
        $validated = $this->validateFilter($request);
        $timetable = $this->resolveTimetable($request->user(), $validated['timetableId'] ?? null);
        [$section, $teacher] = $this->resolveScope($request->user(), $validated);

        return response()->json($this->timetables->todayView($timetable, $section, $teacher));
    }

    /**
     * GET /api/timetable/options — what the current user may filter by.
     */
    public function options(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $role = $this->roleOf($user);

        $sections = in_array($role, ['admin', 'teacher'], true)
            ? Section::with('schoolClass')->where('is_active', true)->get()
                ->sortBy([fn (Section $a, Section $b): int => strnatcasecmp($a->label(), $b->label())])
                ->map(fn (Section $s): array => [
                    'id' => $s->id,
                    'label' => $s->label(),
                    'classId' => $s->class_id,
                    'className' => $s->schoolClass?->class_name ?? '',
                ])
                ->values()->all()
            : [];

        $payload = [
            'role' => $role,
            'teacherId' => $user->teacher?->id,
            'sectionId' => $user->student?->section_id,
            'days' => $this->timetables->days(),
            'sections' => $sections,
            'teachers' => [],
            'timetables' => [],
            'subjects' => [],
            'rooms' => [],
            'academicYear' => $this->timetables->currentAcademicYear(),
        ];

        if ($role === 'admin') {
            $payload['teachers'] = Teacher::orderBy('first_name')->orderBy('last_name')->get()
                ->map(fn (Teacher $t): array => [
                    'id' => $t->id,
                    'name' => $t->full_name,
                    'shortName' => $this->timetables->teacherShortName($t),
                ])->all();
            $payload['timetables'] = Timetable::orderByDesc('academic_year')->orderByDesc('id')->get()
                ->map(fn (Timetable $t): ?array => $this->timetables->formatTimetable($t))->all();
            $payload['subjects'] = Subject::orderBy('name')->get(['id', 'name', 'code'])
                ->map(fn (Subject $s): array => [
                    'id' => $s->id,
                    'name' => $s->name,
                    'code' => $s->code,
                    'colorIndex' => $this->timetables->colorIndex($s->id),
                ])->all();
            $payload['rooms'] = Room::orderBy('name')->get(['id', 'name', 'type'])->toArray();
        }

        return response()->json($payload);
    }

    /**
     * @return array{sectionId?: int|null, teacherId?: int|null, timetableId?: int|null}
     */
    private function validateFilter(Request $request): array
    {
        return $request->validate([
            'sectionId' => ['nullable', 'integer', 'exists:sections,id'],
            'teacherId' => ['nullable', 'integer', 'exists:teachers,id'],
            'timetableId' => ['nullable', 'integer', 'exists:timetables,id'],
        ]);
    }

    /**
     * Admins may open any version; everyone else only ever gets the published one.
     */
    private function resolveTimetable(User $user, ?int $timetableId): ?Timetable
    {
        if ($this->roleOf($user) === 'admin') {
            return $timetableId ? Timetable::find($timetableId) : $this->timetables->defaultAdminTimetable();
        }

        $published = $this->timetables->publishedTimetable();

        if ($timetableId && $published?->id !== $timetableId) {
            abort(403, 'You can only view the published timetable.');
        }

        return $published;
    }

    /**
     * Work out which section or teacher the user is allowed to view.
     *
     * @param  array{sectionId?: int|null, teacherId?: int|null}  $filter
     * @return array{0: Section|null, 1: Teacher|null}
     */
    private function resolveScope(User $user, array $filter): array
    {
        $sectionId = $filter['sectionId'] ?? null;
        $teacherId = $filter['teacherId'] ?? null;

        return match ($this->roleOf($user)) {
            'admin' => $this->adminScope($sectionId, $teacherId),
            'teacher' => $this->teacherScope($user, $sectionId, $teacherId),
            'student' => $this->studentScope($user, $sectionId, $teacherId),
            default => abort(403, 'You do not have access to timetables.'),
        };
    }

    /**
     * @return array{0: Section|null, 1: Teacher|null}
     */
    private function adminScope(?int $sectionId, ?int $teacherId): array
    {
        if ($sectionId) {
            return [Section::findOrFail($sectionId), null];
        }

        if ($teacherId) {
            return [null, Teacher::findOrFail($teacherId)];
        }

        abort(422, 'Choose a class or a teacher.');
    }

    /**
     * @return array{0: Section|null, 1: Teacher|null}
     */
    private function teacherScope(User $user, ?int $sectionId, ?int $teacherId): array
    {
        $own = $user->teacher;

        if ($sectionId) {
            return [Section::findOrFail($sectionId), null];
        }

        if (! $own) {
            abort(422, 'Your account is not linked to a teacher profile.');
        }

        if ($teacherId && $teacherId !== $own->id) {
            abort(403, 'You can only view your own teaching timetable.');
        }

        return [null, $own];
    }

    /**
     * @return array{0: Section|null, 1: Teacher|null}
     */
    private function studentScope(User $user, ?int $sectionId, ?int $teacherId): array
    {
        $ownSectionId = $user->student?->section_id;

        if ($teacherId) {
            abort(403, 'Students can only view their own class timetable.');
        }

        if (! $ownSectionId) {
            abort(422, 'You have not been assigned to a class section yet. Please contact the school office.');
        }

        if ($sectionId && $sectionId !== $ownSectionId) {
            abort(403, 'Students can only view their own class timetable.');
        }

        return [Section::findOrFail($ownSectionId), null];
    }

    private function roleOf(User $user): ?string
    {
        return $user->roleNames()[0] ?? null;
    }
}
