<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SchoolClass;
use App\Models\Section;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SchoolClassController extends Controller
{
    public function index(): JsonResponse
    {
        $classGroups = SchoolClass::query()
            ->withCount('sections')
            ->orderBy('class_name')
            ->get()
            ->map(fn (SchoolClass $c) => [
                'id' => $c->id,
                'className' => $c->class_name,
                'level' => $c->level,
                'isActive' => (bool) $c->is_active,
                'sectionsCount' => (int) $c->sections_count,
            ]);

        $sections = Section::query()
            ->with(['schoolClass', 'classTeacher'])
            ->join('classes', 'classes.id', '=', 'sections.class_id')
            ->orderBy('classes.class_name')
            ->orderBy('sections.section_name')
            ->select('sections.*')
            ->get()
            ->map(fn (Section $s) => $this->formatSection($s));

        return response()->json([
            'classGroups' => $classGroups,
            'classes' => $sections,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'className' => ['required', 'string', 'max:100', Rule::unique('classes', 'class_name')],
            'level' => ['nullable', 'string', 'max:50'],
            'isActive' => ['nullable', 'boolean'],
            'sectionName' => ['nullable', 'string', 'max:50'],
            'roomNumber' => ['nullable', 'string', 'max:50'],
            'classTeacherId' => ['nullable', 'integer', 'exists:teachers,id'],
        ]);

        $isActive = $validated['isActive'] ?? true;

        $schoolClass = SchoolClass::create([
            'class_name' => trim($validated['className']),
            'level' => isset($validated['level']) && trim($validated['level']) !== '' ? trim($validated['level']) : null,
            'is_active' => $isActive,
        ]);

        $createdSection = null;
        $sectionName = trim((string) ($validated['sectionName'] ?? ''));

        if ($sectionName !== '') {
            $section = Section::create([
                'class_id' => $schoolClass->id,
                'section_name' => $sectionName,
                'room_number' => isset($validated['roomNumber']) && trim($validated['roomNumber']) !== ''
                    ? trim($validated['roomNumber'])
                    : null,
                'class_teacher_id' => $validated['classTeacherId'] ?? null,
                'is_active' => $isActive,
            ]);
            $section->load(['schoolClass', 'classTeacher']);
            $createdSection = $this->formatSection($section);
        }

        return response()->json([
            'classGroup' => [
                'id' => $schoolClass->id,
                'className' => $schoolClass->class_name,
                'level' => $schoolClass->level,
                'isActive' => (bool) $schoolClass->is_active,
                'sectionsCount' => $createdSection ? 1 : 0,
            ],
            'schoolClass' => $createdSection,
        ], 201);
    }

    public function update(Request $request, SchoolClass $schoolClass): JsonResponse
    {
        $validated = $request->validate([
            'className' => [
                'required',
                'string',
                'max:100',
                Rule::unique('classes', 'class_name')->ignore($schoolClass->id),
            ],
            'level' => ['nullable', 'string', 'max:50'],
            'isActive' => ['required', 'boolean'],
        ]);

        $schoolClass->update([
            'class_name' => trim($validated['className']),
            'level' => isset($validated['level']) && trim($validated['level']) !== '' ? trim($validated['level']) : null,
            'is_active' => (bool) $validated['isActive'],
        ]);

        return response()->json([
            'classGroup' => [
                'id' => $schoolClass->id,
                'className' => $schoolClass->class_name,
                'level' => $schoolClass->level,
                'isActive' => (bool) $schoolClass->is_active,
                'sectionsCount' => $schoolClass->sections()->count(),
            ],
        ]);
    }

    public function destroy($id): JsonResponse
    {
        $schoolClass = SchoolClass::findOrFail($id);
        $schoolClass->delete();

        return response()->json(['deleted' => true]);
    }

    public function storeSection(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'classId' => ['required', 'integer', 'exists:classes,id'],
            'sectionName' => [
                'required',
                'string',
                'max:50',
                Rule::unique('sections', 'section_name')->where('class_id', $request->input('classId')),
            ],
            'roomNumber' => ['nullable', 'string', 'max:50'],
            'classTeacherId' => ['nullable', 'integer', 'exists:teachers,id'],
            'isActive' => ['nullable', 'boolean'],
        ]);

        $section = Section::create([
            'class_id' => (int) $validated['classId'],
            'section_name' => trim($validated['sectionName']),
            'room_number' => isset($validated['roomNumber']) && trim($validated['roomNumber']) !== ''
                ? trim($validated['roomNumber'])
                : null,
            'class_teacher_id' => $validated['classTeacherId'] ?? null,
            'is_active' => $validated['isActive'] ?? true,
        ]);

        $section->load(['schoolClass', 'classTeacher']);

        return response()->json([
            'section' => $this->formatSection($section),
        ], 201);
    }

    public function updateSection(Request $request, Section $section): JsonResponse
    {
        $validated = $request->validate([
            'classId' => ['required', 'integer', 'exists:classes,id'],
            'sectionName' => [
                'required',
                'string',
                'max:50',
                Rule::unique('sections', 'section_name')
                    ->where('class_id', $request->input('classId'))
                    ->ignore($section->id),
            ],
            'roomNumber' => ['nullable', 'string', 'max:50'],
            'classTeacherId' => ['nullable', 'integer', 'exists:teachers,id'],
            'isActive' => ['required', 'boolean'],
        ]);

        $section->update([
            'class_id' => (int) $validated['classId'],
            'section_name' => trim($validated['sectionName']),
            'room_number' => isset($validated['roomNumber']) && trim($validated['roomNumber']) !== ''
                ? trim($validated['roomNumber'])
                : null,
            'class_teacher_id' => $validated['classTeacherId'] ?? null,
            'is_active' => (bool) $validated['isActive'],
        ]);

        $section->load(['schoolClass', 'classTeacher']);

        return response()->json([
            'section' => $this->formatSection($section),
        ]);
    }

    public function destroySection(Section $section): JsonResponse
    {
        $section->delete();

        return response()->json(['deleted' => true]);
    }

    private function formatSection(Section $s): array
    {
        $teacherName = $s->classTeacher
            ? trim($s->classTeacher->first_name.' '.$s->classTeacher->last_name)
            : 'Unassigned';

        return [
            'id' => $s->id,
            'classId' => $s->class_id,
            'name' => $s->schoolClass?->class_name ?? '',
            'level' => $s->schoolClass?->level,
            'section' => $s->section_name,
            'room' => $s->room_number ?: '—',
            'roomNumber' => $s->room_number,
            'classTeacher' => $teacherName,
            'classTeacherId' => $s->class_teacher_id,
            'isActive' => (bool) $s->is_active,
            'status' => $s->is_active ? 'active' : 'inactive',
        ];
    }
}
