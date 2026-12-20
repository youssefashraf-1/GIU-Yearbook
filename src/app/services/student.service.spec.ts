/* =====================================================================
   FILE: src/app/services/student.service.spec.ts
   LEVEL: UNIT test of a service that makes HTTP calls (Lab 8 pattern).
   WHAT: Lab 9 changed StudentService, so its spec changes too.
   WHY:  The service now sends a QUERY STRING and translates Laravel's
         answer. Both are easy to get wrong, so both get a test.
   ===================================================================== */
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import { Student } from '../models/student.model';
import { StudentQuery } from '../models/student-query.model';
import { StudentService } from './student.service';

describe('StudentService', () => {
  let service: StudentService;
  let http: HttpTestingController;

  const maya: Student = {
    id: 1,
    name: 'Maya Hassan',
    faculty: 'Engineering',
    classYear: 2028,
    quote: 'Build things that make a difference.',
    photo: 'images/placeholder-portrait.svg',
    featured: true,
  };

  const defaultQuery: StudentQuery = {
    search: '',
    faculty: 'all',
    sort: 'featured',
    page: 1,
    perPage: 6,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StudentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // No fake timers this time: the old delay(400) is gone with the mock API.
  it('GETs /students with page, per_page and sort, and nothing else by default', async () => {
    const result = firstValueFrom(service.getStudents(defaultQuery));

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/students`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('per_page')).toBe('6');
    expect(req.request.params.get('sort')).toBe('featured');
    // An unused filter must NOT appear in the URL at all.
    expect(req.request.params.has('search')).toBe(false);
    expect(req.request.params.has('faculty')).toBe(false);

    req.flush({ data: [maya], meta: { current_page: 1, last_page: 8, total: 48 } });
    await result;
  });

  it('sends the filters the user chose', async () => {
    const result = firstValueFrom(
      service.getStudents({ ...defaultQuery, search: ' maya ', faculty: 'Design', sort: 'name', page: 3 }),
    );

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/students`);
    expect(req.request.params.get('search')).toBe('maya'); // trimmed
    expect(req.request.params.get('faculty')).toBe('Design');
    expect(req.request.params.get('sort')).toBe('name');
    expect(req.request.params.get('page')).toBe('3');

    req.flush({ data: [], meta: { current_page: 3, last_page: 3, total: 13 } });
    await result;
  });

  it("translates Laravel's names into ours", async () => {
    const result = firstValueFrom(service.getStudents({ ...defaultQuery, page: 2 }));

    http
      .expectOne((r) => r.url === `${environment.apiUrl}/students`)
      .flush({ data: [maya], meta: { current_page: 2, last_page: 8, total: 48 } });

    expect(await result).toEqual({ items: [maya], total: 48, page: 2, lastPage: 8 });
  });

  it('getStudent unwraps { data } for ONE student', async () => {
    const result = firstValueFrom(service.getStudent(1));

    const req = http.expectOne(`${environment.apiUrl}/students/1`);
    expect(req.request.method).toBe('GET');
    req.flush({ data: maya });

    expect(await result).toEqual(maya);
  });

  it('updateQuote PATCHes only the quote and unwraps { data }', async () => {
    const result = firstValueFrom(service.updateQuote(1, 'Ship it.'));

    const req = http.expectOne(`${environment.apiUrl}/students/1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ quote: 'Ship it.' });
    req.flush({ data: { ...maya, quote: 'Ship it.' } });

    expect((await result).quote).toBe('Ship it.');
  });

  it('passes a server error on to the caller', async () => {
    let failure: unknown;
    service.getStudents(defaultQuery).subscribe({ error: (err) => (failure = err) });

    http
      .expectOne((r) => r.url === `${environment.apiUrl}/students`)
      .flush('Boom', { status: 500, statusText: 'Server Error' });

    expect((failure as { status: number }).status).toBe(500);
  });
});
