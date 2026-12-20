<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class StudentPhotoTest extends TestCase
{
    use RefreshDatabase;

    public function test_photo_replacement_and_deletion(): void
    {
        config(['services.cloudinary' => ['cloud' => 'test', 'key' => 'key', 'secret' => 'test-only', 'folder' => 'yearbook']]);
        Http::preventStrayRequests();
        Http::fake([
            '*/image/upload' => Http::response(['secure_url' => 'https://res.cloudinary.com/test/new.png', 'public_id' => 'new']),
            '*/image/destroy' => Http::response(['result' => 'ok']),
        ]);
        $this->actingAs(User::factory()->create());
        $s = Student::create(['name' => 'Maya', 'faculty' => 'Design', 'class_year' => 2027, 'quote' => 'Hello', 'photo_public_id' => 'old']);
        $photo = new UploadedFile(base_path('postman/fixtures/portrait.png'), 'portrait.png', 'image/png', null, true);
        $this->postJson("/api/students/{$s->id}/photo", ['photo' => $photo])->assertOk()->assertJsonPath('data.photo', 'https://res.cloudinary.com/test/new.png');
        $this->deleteJson("/api/students/{$s->id}")->assertNoContent();
        $this->assertDatabaseMissing('students', ['id' => $s->id]);
        foreach (['old', 'new'] as $id) {
            Http::assertSent(fn ($r) => str_ends_with($r->url(), '/destroy') && $r['public_id'] === $id);
        }
    }

    public function test_unavailable_image_service_preserves_the_old_photo(): void
    {
        config(['services.cloudinary.cloud' => null]);
        $this->actingAs(User::factory()->create());
        $s = Student::create(['name' => 'Maya', 'faculty' => 'Design', 'class_year' => 2027, 'quote' => 'Hello', 'photo' => 'old.png']);
        $photo = new UploadedFile(base_path('postman/fixtures/portrait.png'), 'portrait.png', 'image/png', null, true);
        $this->postJson("/api/students/{$s->id}/photo", ['photo' => $photo])->assertStatus(502);
        $this->assertDatabaseHas('students', ['id' => $s->id, 'photo' => 'old.png']);
    }
}
