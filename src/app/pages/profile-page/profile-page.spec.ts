/* =====================================================================
   FILE: src/app/pages/profile-page/profile-page.spec.ts
   LEVEL: UNIT test of a component with THREE fakes (Lab 8, Step 6):
          AuthService, StudentService and StoryDraftService.
   LAB 10B: StudentService.getStudent(id) replaced getStudents().
   ===================================================================== */
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { User } from '../../models/auth.model';
import { StoredStoryDraft } from '../../models/story-draft.model';
import { Student } from '../../models/student.model';
import { AuthService } from '../../services/auth.service';
import { StoryDraftService } from '../../services/story-draft.service';
import { StudentService } from '../../services/student.service';
import { ProfilePage } from './profile-page';

describe('ProfilePage', () => {
  const maya: Student = {
    id: 1,
    name: 'Maya Hassan',
    faculty: 'Engineering',
    classYear: 2028,
    quote: 'Build things that make a difference.',
    photo: 'maya.jpg',
    featured: true,
  };
  const auth = {
    currentUser: signal<User>({ studentId: maya.id, name: maya.name, email: 'maya@example.test' }),
    logout: vi.fn(),
  };
  // Lab 10B: the page asks Laravel for exactly ONE student.
  const students = {
    getStudent: vi.fn(() => of(maya)),
    updateQuote: vi.fn<StudentService['updateQuote']>(),
  };
  const savedAt = '2026-11-12T14:32:05.000Z';
  const savedDraft: StoredStoryDraft = {
    savedAt,
    values: {
      quote: 'My draft quote',
      story: 'My first year at GIU.',
      moment: 'Demo day',
      next: 'Graduate school',
      consent: true,
    },
  };
  const drafts = {
    load: vi.fn<StoryDraftService['load']>(),
    save: vi.fn<StoryDraftService['save']>(),
    clear: vi.fn<StoryDraftService['clear']>(),
  };
  let fixture: ComponentFixture<ProfilePage>;
  let element: HTMLElement;

  beforeEach(() => {
    students.getStudent.mockClear();
    drafts.load.mockReset().mockReturnValue(null);
    drafts.save.mockReset().mockReturnValue(savedAt);
    drafts.clear.mockReset();
    students.updateQuote.mockReset().mockImplementation((_id, quote) => of({ ...maya, quote }));
    TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: StudentService, useValue: students },
        { provide: StoryDraftService, useValue: drafts },
      ],
    });
  });

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(ProfilePage);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  function quoteInput(): HTMLInputElement {
    return element.querySelector<HTMLInputElement>('#quote')!;
  }

  function status(): string | null | undefined {
    return element.querySelector('.actions__status')?.textContent;
  }

  async function clickSaveDraft(): Promise<void> {
    element.querySelector<HTMLButtonElement>('.actions__buttons .btn')!.click();
    await fixture.whenStable();
  }

  it('asks Laravel for exactly the signed-in student', async () => {
    await render();

    expect(students.getStudent).toHaveBeenCalledExactlyOnceWith(maya.id);
  });

  it('fills in the directory quote when the signed-in student has no draft', async () => {
    await render();

    expect(drafts.load).toHaveBeenCalledExactlyOnceWith(maya.id);
    expect(quoteInput().value).toBe(maya.quote);
    expect(status()).toContain('No changes yet');
  });

  it('restores the saved draft fields, including the draft quote', async () => {
    drafts.load.mockReturnValue(savedDraft);
    await render();

    expect(quoteInput().value).toBe(savedDraft.values.quote);
    expect(element.querySelector<HTMLTextAreaElement>('#story')?.value).toBe(
      savedDraft.values.story,
    );
    expect(element.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(true);
    expect(status()).toContain('Draft saved');
  });

  it('marks edits as unsaved and submits the edited form to the draft service', async () => {
    await render();
    const quote = quoteInput();
    quote.value = 'A new quote';
    quote.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(status()).toContain('Unsaved changes');
    await clickSaveDraft();

    expect(drafts.save).toHaveBeenCalledExactlyOnceWith(maya.id, {
      quote: 'A new quote',
      story: '',
      moment: '',
      next: '',
      consent: false,
    });
    expect(status()).toContain('Draft saved');
  });

  it('shows a storage error when the draft service cannot save', async () => {
    drafts.save.mockReturnValue(null);
    await render();
    await clickSaveDraft();

    expect(status()).toContain('Could not save');
  });

  // ---- Lab 7 take-home, Steps 16 and 17 ----------------------------------
  function publishButton(): HTMLButtonElement {
    return element.querySelector<HTMLButtonElement>('.actions__buttons .btn--primary')!;
  }

  async function tickConsent(): Promise<void> {
    const box = element.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    box.click();
    await fixture.whenStable();
  }

  it('does not publish without consent and says why', async () => {
    await render();
    publishButton().click();
    await fixture.whenStable();

    expect(students.updateQuote).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Tick the box to publish your profile.');
  });

  it('publishes the quote, clears the draft and shows Published', async () => {
    await render();
    await tickConsent();
    publishButton().click();
    await fixture.whenStable();

    expect(students.updateQuote).toHaveBeenCalledExactlyOnceWith(maya.id, maya.quote);
    expect(drafts.clear).toHaveBeenCalledExactlyOnceWith(maya.id);
    expect(status()).toContain('Published');
    expect(element.querySelector('.badge')?.textContent).toContain('Published');
  });

  it('shows an error when the server refuses to publish', async () => {
    students.updateQuote.mockReturnValue(throwError(() => new Error('401')));
    await render();
    await tickConsent();
    publishButton().click();
    await fixture.whenStable();

    expect(drafts.clear).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Could not publish your profile.');
  });

  it('reports unsaved changes to the leave guard until the draft is saved', async () => {
    await render();
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);

    const quote = quoteInput();
    quote.value = 'Changed';
    quote.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);

    await clickSaveDraft();
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });
});
