<?php

namespace App\Http\Controllers;

use App\Http\Resources\StudentResource;
use App\Models\Student;
use App\Services\CloudinaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class StudentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'faculty' => ['nullable', Rule::in(Student::FACULTIES)],
            'sort' => ['nullable', Rule::in(['featured', 'name'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'between:1,50'],
        ]);
        $students = Student::query()->filter($filters);
        if (($filters['sort'] ?? null) === 'name') {
            $students->orderBy('name');
        } else {
            $students->orderByDesc('featured');
        }
        return StudentResource::collection($students->orderBy('id')->paginate($filters['per_page'] ?? 6)->withQueryString());
    }

    private function fields(Request $request): array
    {
        $presence = $request->isMethod('patch') ? 'sometimes' : 'required';
        $fields = $request->validate([
            'name' => [$presence, 'required', 'string', 'max:100'],
            'faculty' => [$presence, 'required', Rule::in(Student::FACULTIES)],
            'classYear' => [$presence, 'required', 'integer', 'between:2020,2040'],
            'quote' => [$presence, 'required', 'string', 'max:160'],
            'featured' => ['sometimes', 'required', 'boolean'],
        ]);
        if (isset($fields['classYear'])) {
            $fields['class_year'] = $fields['classYear'];
            unset($fields['classYear']);
        }
        if ($request->isMethod('put')) {
            $fields['featured'] ??= false;
        }
        return $fields;
    }

    public function store(Request $request): JsonResponse
    {
        return (new StudentResource(Student::create($this->fields($request))))->response()->setStatusCode(201);
    }

    public function show(Student $student): StudentResource
    {
        return new StudentResource($student);
    }

    public function update(Request $request, Student $student): StudentResource
    {
        $student->update($this->fields($request));
        return new StudentResource($student);
    }

    public function uploadPhoto(Request $request, Student $student, CloudinaryService $images): StudentResource
    {
        $request->validate(['photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048']]);
        $old = $student->photo_public_id;
        $new = $images->upload($request->file('photo'));
        try {
            $student->update(['photo' => $new['secure_url'], 'photo_public_id' => $new['public_id']]);
        } catch (\Throwable $error) {
            $images->delete($new['public_id']);
            throw $error;
        }
        if ($old && $old !== $new['public_id']) {
            $images->delete($old);
        }
        return new StudentResource($student);
    }

    public function destroy(Student $student, CloudinaryService $images): Response
    {
        if ($student->photo_public_id) {
            $images->delete($student->photo_public_id);
        }
        $student->delete();
        return response()->noContent();
    }
}
