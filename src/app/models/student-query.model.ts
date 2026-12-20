/* =====================================================================
   FILE: src/app/models/student-query.model.ts
   WHAT: Two small interfaces for talking to the paginated API.
   WHY:  The page says WHAT it wants (StudentQuery). The service turns that
         into a URL. The page never builds a URL or reads Laravel's JSON.
   ===================================================================== */
import { Student } from './student.model';

// STEP 1: What the user asked for. One object = one request.
export interface StudentQuery {
  search: string;
  faculty: string; // 'all' or one faculty name
  sort: 'featured' | 'name';
  page: number; // starts at 1, like Laravel
  perPage: number;
}

// STEP 2: What the page gets back, in OUR words (not Laravel's).
export interface StudentPage {
  items: Student[];
  total: number; // how many students match, across ALL pages
  page: number;
  lastPage: number;
}
