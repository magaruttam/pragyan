<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Room;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RoomController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['rooms' => Room::orderBy('name')->get(['id', 'name', 'type'])]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:rooms,name'],
            'type' => ['nullable', 'string', 'max:50'],
        ]);

        $room = Room::create($validated);

        return response()->json(['room' => $room->only(['id', 'name', 'type'])], 201);
    }

    public function update(Request $request, Room $room): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('rooms', 'name')->ignore($room->id)],
            'type' => ['nullable', 'string', 'max:50'],
        ]);

        $room->update($validated);

        return response()->json(['room' => $room->only(['id', 'name', 'type'])]);
    }

    public function destroy(Room $room): JsonResponse
    {
        $room->delete();

        return response()->json(['deleted' => true]);
    }
}
