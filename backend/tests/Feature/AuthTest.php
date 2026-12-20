<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Lab 10C: the login on the server. The same checks as the Postman Auth
 * and Protected writes folders, so CI catches a broken login.
 */
class AuthTest extends TestCase
{
    use RefreshDatabase;

    /** Pretend to be the Angular app, so Sanctum starts a session. */
    private function fromSpa(): static
    {
        return $this->withHeaders(['Origin' => 'http://localhost:4200', 'Referer' => 'http://localhost:4200/']);
    }

    public function test_the_seeder_links_the_login_to_maya_and_hashes_the_password(): void
    {
        $this->seed(DatabaseSeeder::class);

        $user = User::where('email', 'mock.user@student.giu-uni.de')->firstOrFail();
        $this->assertSame(Student::where('name', 'Maya Hassan')->value('id'), $user->student_id);
        $this->assertNotSame('password123', $user->password);
        $this->assertStringStartsWith('$2y$', $user->password);
    }

    public function test_a_wrong_password_answers_422_with_the_login_page_message(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->fromSpa()->postJson('/api/auth/login', [
            'email' => 'mock.user@student.giu-uni.de',
            'password' => 'wrong-password',
        ])->assertStatus(422)->assertJsonPath('message', 'Wrong username or password');

        $this->assertGuest();
    }

    public function test_a_good_login_answers_with_the_user_angular_expects(): void
    {
        $this->seed(DatabaseSeeder::class);
        $mayaId = Student::where('name', 'Maya Hassan')->value('id');

        $this->fromSpa()->postJson('/api/auth/login', [
            'email' => 'mock.user@student.giu-uni.de',
            'password' => 'password123',
            'remember' => false,
        ])->assertOk()->assertExactJson(['studentId' => $mayaId, 'name' => 'Maya Hassan']);

        $this->assertAuthenticated();
    }

    public function test_me_answers_401_for_a_visitor_and_the_user_when_signed_in(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();

        $user = User::factory()->create(['name' => 'Maya Hassan']);
        $user->forceFill(['student_id' => 7])->save();

        $this->actingAs($user)->getJson('/api/auth/me')
            ->assertOk()->assertExactJson(['studentId' => 7, 'name' => 'Maya Hassan']);
    }

    public function test_logout_ends_the_session(): void
    {
        $this->postJson('/api/auth/logout')->assertUnauthorized();

        $this->actingAs(User::factory()->create());
        $this->fromSpa()->postJson('/api/auth/logout')->assertNoContent();

        $this->assertGuest('web');
    }

    public function test_reading_is_public_but_writes_need_a_signed_in_user(): void
    {
        $student = Student::create(['name' => 'Omar', 'faculty' => 'Design', 'class_year' => 2028, 'quote' => 'Hi']);
        $body = ['name' => 'Lina', 'faculty' => 'Business', 'classYear' => 2028, 'quote' => 'Hello'];

        // Signed out: reading works, every write is 401 (not 403: we do not know WHO you are).
        $this->getJson('/api/students')->assertOk();
        $this->getJson("/api/students/{$student->id}")->assertOk();
        $this->postJson('/api/students', $body)->assertUnauthorized();
        $this->patchJson("/api/students/{$student->id}", ['featured' => true])->assertUnauthorized();
        $this->putJson("/api/students/{$student->id}", $body)->assertUnauthorized();
        $this->deleteJson("/api/students/{$student->id}")->assertUnauthorized();
        $this->postJson("/api/students/{$student->id}/photo")->assertUnauthorized();
        $this->assertDatabaseHas('students', ['id' => $student->id, 'featured' => false]);

        // Signed in: the same writes go through.
        $this->actingAs(User::factory()->create());
        $created = $this->postJson('/api/students', $body)->assertCreated()->json('data.id');
        $this->patchJson("/api/students/{$created}", ['featured' => true])->assertOk()->assertJsonPath('data.featured', true);
        $this->deleteJson("/api/students/{$created}")->assertNoContent();
    }
}
