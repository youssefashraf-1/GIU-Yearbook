/* =====================================================================
   FILE: src/app/pages/profile-page/profile-page.spec.ts
   LEVEL: UNIT test of a component with FAKE services.
   WHAT: Lab 10B: the profile asks for exactly ONE student
         (getStudent(id)) instead of searching a loaded list.
   ===================================================================== */
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { User } from '../../models/auth.model';
import { Student } from '../../models/student.model';
import { AuthService } from '../../services/auth.service';
import { StudentService } from '../../services/student.service';
import { ProfilePage } from './profile-page';

describe('ProfilePage (unit)', () => {
  const maya: Student = {
    id: 1,
    name: 'Maya Hassan',
    faculty: 'Engineering',
    classYear: 2028,
    quote: 'Build things that make a difference.',
    photo: 'images/placeholder-portrait.svg',
    featured: true,
  };

  const service = { getStudent: vi.fn() };
  const auth = {
    currentUser: signal<User | null>({ studentId: 1, name: 'Maya Hassan' }),
    logout: vi.fn(),
  };

  beforeEach(() => {
    localStorage.clear();
    service.getStudent.mockReset();
    service.getStudent.mockReturnValue(of(maya));
    TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideRouter([]),
        { provide: StudentService, useValue: service },
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  it('asks Laravel for exactly the signed-in student', async () => {
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();

    expect(service.getStudent).toHaveBeenCalledTimes(1);
    expect(service.getStudent).toHaveBeenCalledWith(1);
  });

  it("fills the form with the student's quote", async () => {
    const fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Maya Hassan');
    const quote = el.querySelector('textarea, input[formControlName="quote"]') as
      | HTMLTextAreaElement
      | HTMLInputElement
      | null;
    expect(quote?.value).toBe(maya.quote);
  });
});
