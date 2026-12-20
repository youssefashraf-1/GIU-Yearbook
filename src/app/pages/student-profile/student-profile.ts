/* =====================================================================
   FILE: pages/student-profile/student-profile.ts
   WHAT: One student's story at /students/:id.
   LAB 9: The directory only holds ONE page of students now, so this page
          can no longer look the student up in a loaded list. It asks
          Laravel for exactly one student: GET /api/students/{id}.
   ===================================================================== */
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, map, of, startWith, switchMap } from 'rxjs';
import { Student } from '../../models/student.model';
import { StudentService } from '../../services/student.service';

type ProfileState =
  | { status: 'loading' }
  | { status: 'loaded'; student: Student }
  | { status: 'missing' }
  | { status: 'error' };

@Component({
  imports: [RouterLink],
  template: `
    <article class="profile">
      <a class="btn" routerLink="/">Back to all students</a>

      @switch (state().status) {
        @case ('loading') {
          <p role="status">Loading student…</p>
        }
        @case ('error') {
          <p role="alert">We could not load this student. Please try again.</p>
        }
        @case ('loaded') {
          @if (profile(); as s) {
            <h1>{{ s.name }}</h1>
            <p>{{ s.faculty }} · Class of {{ s.classYear }}</p>
            <blockquote>“{{ s.quote }}”</blockquote>
          }
        }
        @default {
          <h1>Student not found</h1>
        }
      }
    </article>
  `,
  styles: `
    .profile {
      display: grid;
      justify-items: start;
      gap: var(--space-4);
      padding-block: var(--space-6);
    }
  `,
})
export class StudentProfile {
  private readonly route = inject(ActivatedRoute);
  private readonly students = inject(StudentService);

  // Every new :id sends one request. switchMap drops the answer for an old id.
  protected readonly state = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('id') ?? ''),
      switchMap((id): Observable<ProfileState> => {
        if (!/^\d+$/.test(id)) {
          return of({ status: 'missing' });
        }
        return this.students.getStudent(Number(id)).pipe(
          map((student): ProfileState => ({ status: 'loaded', student })),
          catchError((error: { status?: number }) =>
            of<ProfileState>(error?.status === 404 ? { status: 'missing' } : { status: 'error' }),
          ),
          startWith<ProfileState>({ status: 'loading' }),
        );
      }),
    ),
    { initialValue: { status: 'loading' } as ProfileState },
  );

  protected readonly profile = computed(() => {
    const s = this.state();
    return s.status === 'loaded' ? s.student : null;
  });
}
