<?php

namespace Database\Seeders;

use App\Models\Student;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // The login belongs to the student you created first in Lab 9 (Maya).
        // On an empty database (for example in CI) we create her, so the
        // login always has a student to point to.
        $studentId = Student::where('name', 'Maya Hassan')->value('id')
            ?? Student::create([
                'name' => 'Maya Hassan',
                'faculty' => 'Engineering',
                'class_year' => 2028,
                'quote' => 'Build things that make a difference.',
                'featured' => true,
            ])->id;

        // STEP 2: The same account the mock server had. FOR THE LAB ONLY:
        // a real project never writes a password in code.
        // The password is hashed for us: the User model has a 'hashed' cast.
        // updateOrCreate: running db:seed twice does not crash on the unique email.
        User::updateOrCreate(
            ['email' => 'mock.user@student.giu-uni.de'],
            ['name' => 'Maya Hassan', 'password' => 'password123'],
        )->forceFill(['student_id' => $studentId])->save();
    }
}
