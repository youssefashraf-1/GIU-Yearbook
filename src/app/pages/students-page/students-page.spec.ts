/* =====================================================================
   FILE: src/app/pages/students-page/students-page.spec.ts
   LEVEL: UNIT test of a component with a FAKE service.
   WHAT: The page is tested ALONE. StudentService is a fake, so there is
         no HTTP and no Laravel. We check WHAT THE PAGE ASKS FOR.
   ===================================================================== */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { Student } from '../../models/student.model';
import { StudentPage } from '../../models/student-query.model';
import { StudentService } from '../../services/student.service';
import { StudentsPage } from './students-page';

describe('StudentsPage (unit)', () => {
  let fixture: ComponentFixture<StudentsPage>;
  let el: HTMLElement;

  const student = (id: number, name: string): Student => ({
    id,
    name,
    faculty: 'Engineering',
    classYear: 2028,
    quote: 'A quote.',
    photo: 'images/placeholder-portrait.svg',
    featured: false,
  });

  // STEP 1: A fake page of results. 48 students over 8 pages, we hold page 1.
  const page1: StudentPage = {
    items: [student(1, 'Maya Hassan'), student(2, 'Adam Schneider')],
    total: 48,
    page: 1,
    lastPage: 8,
  };

  const service = { getStudents: vi.fn() };

  const defaultQuery = { search: '', faculty: 'all', sort: 'featured', page: 1, perPage: 6 };

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(StudentsPage);
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  // The same helper as Lab 8: change a <select> the way a user does.
  async function choose(selector: string, value: string): Promise<void> {
    const select = el.querySelector(selector) as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  beforeEach(() => {
    service.getStudents.mockReset();
    service.getStudents.mockReturnValue(of(page1));

    // provideRouter([]) is needed: each StudentCard has a routerLink.
    TestBed.configureTestingModule({
      imports: [StudentsPage],
      providers: [provideRouter([]), { provide: StudentService, useValue: service }],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('asks for page 1 with no filters when it opens, exactly once', async () => {
    await render();

    expect(service.getStudents).toHaveBeenCalledTimes(1);
    expect(service.getStudents).toHaveBeenCalledWith(defaultQuery);
  });

  it('shows one card per student of the page and the total', async () => {
    await render();

    expect(el.querySelectorAll('app-student-card').length).toBe(2);
    expect(el.querySelector('.filters__count')?.textContent).toContain('48 student stories');
    expect(el.querySelector('.end__message')?.textContent).toContain('Showing 1–2 of 48 students.');
  });

  it('sends the chosen faculty and goes back to page 1', async () => {
    await render();

    await choose('.field--select select', 'Design'); // the first select is the faculty

    expect(service.getStudents).toHaveBeenLastCalledWith({ ...defaultQuery, faculty: 'Design', page: 1 });
  });

  it('goes back to page 1 when a filter changes while on another page', async () => {
    await render();
    window.scrollTo = vi.fn(); // jsdom does not implement scrolling
    const two = Array.from(el.querySelectorAll('.pager__btn')).find(
      (b) => b.textContent?.trim() === '2',
    ) as HTMLButtonElement;
    two.click();
    await fixture.whenStable();
    expect(service.getStudents).toHaveBeenLastCalledWith({ ...defaultQuery, page: 2 });

    await choose('.field--select select', 'Design');

    // COMMON MISTAKE target: staying on page 2 of the OLD results.
    expect(service.getStudents).toHaveBeenLastCalledWith({ ...defaultQuery, faculty: 'Design', page: 1 });
  });

  it('sends the chosen sort order', async () => {
    await render();

    await choose('.filters .field--select:nth-of-type(3) select, .filters label:nth-of-type(3) select', 'name');

    expect(service.getStudents).toHaveBeenLastCalledWith({ ...defaultQuery, sort: 'name' });
  });

  it('asks for page 2 when the paginator says so', async () => {
    await render();

    // With 8 pages the paginator shows: Previous 1 2 … 8 Next. Click "2".
    const two = Array.from(el.querySelectorAll('.pager__btn')).find(
      (b) => b.textContent?.trim() === '2',
    ) as HTMLButtonElement;
    window.scrollTo = vi.fn(); // jsdom does not implement scrolling
    two.click();
    await fixture.whenStable();

    expect(service.getStudents).toHaveBeenLastCalledWith({ ...defaultQuery, page: 2 });
  });

  it('waits until the user stops typing before it asks Laravel', async () => {
    // debounceTime uses setInterval and Date, so those are the two clocks we fake.
    // We leave setTimeout alone: Angular needs it, and whenStable() would hang.
    // COMMON MISTAKE: turning the fake clock on AFTER render(). The page has
    // already started a real 300 ms timer by then, and moving the fake clock
    // does nothing to it.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    await render();
    service.getStudents.mockClear();

    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'maya';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    await vi.advanceTimersByTimeAsync(299);
    expect(service.getStudents).not.toHaveBeenCalled(); // still waiting

    await vi.advanceTimersByTimeAsync(1);
    await fixture.whenStable();
    expect(service.getStudents).toHaveBeenCalledTimes(1);
    expect(service.getStudents).toHaveBeenCalledWith({ ...defaultQuery, search: 'maya' });
  });

  it('shows the empty message when nothing matches', async () => {
    service.getStudents.mockReturnValue(of({ items: [], total: 0, page: 1, lastPage: 1 }));
    await render();

    expect(el.querySelector('.status')?.textContent).toContain('No students match');
  });

  it('shows the error message when the request fails, and recovers on the next query', async () => {
    service.getStudents.mockReturnValue(throwError(() => new Error('Laravel is down')));
    await render();
    expect(el.querySelector('.status--error')?.textContent).toContain('could not load');

    // COMMON MISTAKE target: with catchError AFTER switchMap, the stream would be dead now.
    service.getStudents.mockReturnValue(of(page1));
    await choose('.field--select select', 'Business');

    expect(el.querySelector('.status--error')).toBeNull();
    expect(el.querySelectorAll('app-student-card').length).toBe(2);
  });
});
