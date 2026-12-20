/* =====================================================================
   FILE: pages/students-page/students-page.ts
   WHAT: The landing page: title, filters, the grid of student cards and
         a paginator.
   FIGMA: Frame "Class of 2028 · Student directory".

   LAB 9: Laravel now does the searching, filtering, sorting and paging.
   This page only remembers WHAT THE USER ASKED FOR (one `query` signal)
   and shows the answer. Every time the query changes, one new request goes out.

   WHAT STUDENTS PRACTISE HERE
   1. One signal that describes the request (the "query")
   2. Turning a signal into a stream with toObservable
   3. debounceTime (wait while typing) and switchMap (drop stale answers)
   4. Loading / error / empty states, and a reusable Paginator
   ===================================================================== */
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, filter, of, switchMap, tap } from 'rxjs';

import { FACULTIES } from '../../models/student.model';
import { StudentPage, StudentQuery } from '../../models/student-query.model';
import { StudentService } from '../../services/student.service';
import { StudentCard } from '../../components/student-card/student-card';
import { Paginator } from '../../components/paginator/paginator';

@Component({
  imports: [StudentCard, Paginator],
  selector: 'app-student-page',
  templateUrl: './students-page.html',
  styleUrl: './students-page.css',
})
export class StudentsPage {
  private readonly studentService = inject(StudentService);

  // The faculty dropdown loops over a fixed list now (see student.model.ts).
  protected readonly faculties = FACULTIES;

  // STEP 1: STATE.
  // `query` is EVERYTHING the server needs to know. Change it, and a new
  // request is sent. It is a plain object, so we always replace it with a
  // new one ({ ...q, page: 2 }) instead of changing it in place.
  protected readonly query = signal<StudentQuery>({
    search: '',
    faculty: 'all',
    sort: 'featured',
    page: 1,
    perPage: 6,
  });

  // What the user has typed so far. It changes on EVERY key press, so it
  // must not trigger a request by itself (see STEP 3).
  protected readonly searchBox = signal('');

  // The answer from Laravel: ONE page of students plus the total.
  protected readonly result = signal<StudentPage>({ items: [], total: 0, page: 1, lastPage: 1 });
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal('');

  // STEP 2: DERIVED STATE. "Showing 7–12 of 48 students."
  protected readonly firstShown = computed(
    () => (this.result().page - 1) * this.query().perPage + 1,
  );
  protected readonly lastShown = computed(
    () => this.firstShown() + this.result().items.length - 1,
  );
  protected readonly totalLabel = computed(() => String(this.result().total).padStart(2, '0'));

  constructor() {
    // STEP 3: Typing. Wait until the user stops for 300 ms, then update the
    // query. Without debounceTime, typing "maya" would send 4 requests.
    // filter(...) skips the very first value ('') because it equals the query we already have.
    toObservable(this.searchBox)
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        filter((text) => text.trim() !== this.query().search),
        takeUntilDestroyed(),
      )
      // A new search starts again at page 1. COMMON MISTAKE: staying on page 5
      // of the OLD results and seeing an empty page.
      .subscribe((text) => this.query.update((q) => ({ ...q, search: text.trim(), page: 1 })));

    // STEP 4: Loading. Every new query sends a request.
    // switchMap CANCELS the previous request when a new query arrives, so a
    // slow old answer can never overwrite a newer one.
    toObservable(this.query)
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.errorMessage.set('');
        }),
        switchMap((q) =>
          this.studentService.getStudents(q).pipe(
            // COMMON MISTAKE: putting catchError AFTER switchMap. The first
            // error would end the stream and the page would never load again.
            catchError(() => {
              this.errorMessage.set('We could not load the students. Please try again.');
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        if (page) {
          this.result.set(page);
        }
        this.loading.set(false);
      });
  }

  // Event handlers. Each reads what the user did and updates a signal.
  protected onSearch(event: Event): void {
    this.searchBox.set((event.target as HTMLInputElement).value);
  }

  // A filter or sort change starts again at page 1.
  protected onFacultyChange(event: Event): void {
    const faculty = (event.target as HTMLSelectElement).value;
    this.query.update((q) => ({ ...q, faculty, page: 1 }));
  }

  protected onSortChange(event: Event): void {
    const sort = (event.target as HTMLSelectElement).value as StudentQuery['sort'];
    this.query.update((q) => ({ ...q, sort, page: 1 }));
  }

  // The Paginator tells us which page the user wants.
  protected onPageChange(page: number): void {
    this.query.update((q) => ({ ...q, page }));
    this.scrollToTop();
  }

  protected scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
