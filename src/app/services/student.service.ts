/* =====================================================================
   FILE: src/app/services/student.service.ts
   WHAT: The ONLY place in the app that knows where student data
         comes from.
   WHY:  Components just ask for students. They don't care whether the
         answer comes from a JSON file or from Laravel. When the backend
         changes, you change THIS file and no component needs to change.
         (This idea is called "separation of concerns".)

   LAB 9: The mock JSON file is gone for students. Laravel now filters,
          sorts and paginates, so we send the question in the URL:
          GET /api/students?search=maya&faculty=Design&sort=name&page=2
   ===================================================================== */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../environments/environment';
import { Student } from '../models/student.model';
import { StudentPage, StudentQuery } from '../models/student-query.model';

// STEP 1: The shape of Laravel's paginated answer. We only describe the
// parts we use. Look at a real response in Postman to see the rest.
interface ApiStudentPage {
  data: Student[];
  meta: { current_page: number; last_page: number; total: number };
}

@Injectable({ providedIn: 'root' })
export class StudentService {
  private http = inject(HttpClient);

  // STEP 2: Turn a StudentQuery into query-string parameters.
  // HttpParams is IMMUTABLE: .set() returns a NEW object.
  // COMMON MISTAKE: writing params.set('page', 2) on its own line and
  // throwing away the result. Nothing changes: always reassign.
  getStudents(query: StudentQuery): Observable<StudentPage> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('per_page', query.perPage)
      .set('sort', query.sort);

    // Only send the filters the user actually used. An empty ?search= is noise.
    if (query.search.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.faculty !== 'all') {
      params = params.set('faculty', query.faculty);
    }

    return this.http
      .get<ApiStudentPage>(`${environment.apiUrl}/students`, { params })
      .pipe(
        // STEP 3: Translate Laravel's names into ours, in ONE place.
        map((res) => ({
          items: res.data,
          total: res.meta.total,
          page: res.meta.current_page,
          lastPage: res.meta.last_page,
        })),
      );
  }

  // STEP 4: One student. Laravel wraps a single resource in { data: ... } too.
  getStudent(id: number): Observable<Student> {
    return this.http
      .get<{ data: Student }>(`${environment.apiUrl}/students/${id}`)
      .pipe(map((res) => res.data));
  }

  // STEP 5 (Lab 7 take-home, Step 16): publish the profile quote.
  // PATCH changes only the fields we send. The route needs a signed-in
  // session (auth:sanctum), so Angular sends the cookie and X-XSRF-TOKEN.
  updateQuote(id: number, quote: string): Observable<Student> {
    return this.http
      .patch<{ data: Student }>(`${environment.apiUrl}/students/${id}`, { quote })
      .pipe(map((res) => res.data));
  }
}
