import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, map } from 'rxjs';
import type { Student } from '../../models/student.model';
import type { HasUnsavedChanges } from '../../guards/unsaved-changes.guard';
import { AuthService } from '../../services/auth.service';
import { StoryDraftService } from '../../services/story-draft.service';
import { StudentService } from '../../services/student.service';

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
  // STEP 17: closing or reloading the tab with unsaved changes asks first.
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class ProfilePage implements OnInit, HasUnsavedChanges {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly students = inject(StudentService);
  private readonly drafts = inject(StoryDraftService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = this.fb.group({
    quote: ['', [Validators.required, Validators.maxLength(160)]],
    story: ['', [Validators.maxLength(1000)]],
    moment: ['', [Validators.maxLength(200)]],
    next: ['', [Validators.maxLength(120)]],
    // A draft may be incomplete, but publishing needs consent (Step 16).
    consent: [false, [Validators.requiredTrue]],
  });
  protected readonly values = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );
  protected readonly quoteLength = computed(() => this.values().quote.length);
  protected readonly student = signal<Student | null>(null);
  protected readonly user = this.auth.currentUser;
  protected readonly changed = signal(false);
  protected readonly savedAt = signal<string | null>(null);
  protected readonly storageError = signal(false);
  protected readonly loadError = signal('');
  protected readonly signOutError = signal(false);
  protected readonly signingOut = signal(false);
  protected readonly published = signal(false);
  protected readonly publishing = signal(false);
  protected readonly publishTried = signal(false);
  protected readonly publishError = signal(false);

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.changed.set(true);
      this.published.set(false);
    });
  }

  ngOnInit(): void {
    const user = this.user();
    if (!user) {
      void this.router.navigateByUrl('/login');
      return;
    }

    // LAB 9: The list is paginated now, so the signed-in student might not be
    // on page 1. We ask Laravel for exactly ONE student: GET /api/students/{id}.
    this.students
      .getStudent(user.studentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (student) => {
          if (!student) {
            this.loadError.set('There is no yearbook profile for this account.');
            return;
          }

          const draft = this.drafts.load(student.id);
          this.form.patchValue(draft?.values ?? { quote: student.quote });
          this.savedAt.set(draft?.savedAt ?? null);
          this.changed.set(false);
          this.student.set(student);
        },
        error: () =>
          this.loadError.set('Could not load your profile. Refresh the page to try again.'),
      });
  }

  protected saveDraft(): void {
    const student = this.student();
    if (!student) {
      return;
    }

    const time = this.drafts.save(student.id, this.form.getRawValue());
    this.storageError.set(time === null);
    if (time) {
      this.savedAt.set(time);
      this.changed.set(false);
    }
  }

  // STEP 16: Publish. A draft may be invalid, a published profile may not:
  // the quote must be filled in (max 160) and the consent box ticked.
  protected publish(): void {
    const student = this.student();
    if (!student || this.publishing()) {
      return;
    }
    this.publishTried.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.publishing.set(true);
    this.publishError.set(false);
    this.students
      .updateQuote(student.id, this.form.controls.quote.value.trim())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.publishing.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.student.set(updated);
          // The server has it now, so the local draft is no longer needed.
          this.drafts.clear(updated.id);
          this.savedAt.set(null);
          this.changed.set(false);
          this.published.set(true);
        },
        error: () => this.publishError.set(true),
      });
  }

  // STEP 17: the leave guard (unsavedChangesGuard) asks this before the
  // router leaves /profile.
  hasUnsavedChanges(): boolean {
    return this.changed();
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
    }
  }

  protected signOut(): void {
    if (this.signingOut()) {
      return;
    }
    this.signingOut.set(true);
    this.signOutError.set(false);
    this.auth
      .logout()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.signingOut.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/'),
        error: () => this.signOutError.set(true),
      });
  }
}
