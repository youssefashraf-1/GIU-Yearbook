/* =====================================================================
   FILE: src/app/app.routes.ts
   WHAT: The map between URLs and pages.
   WHY:  A single-page app never reloads. The router swaps the page
         inside <router-outlet> (see app.html) when the URL changes.
   ===================================================================== */
import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { unsavedChangesGuard } from './guards/unsaved-changes.guard';

import { StudentsPage } from './pages/students-page/students-page';
import { PlaceholderPage } from './pages/placeholder-page/placeholder-page';

import { StudentProfile } from './pages/student-profile/student-profile';

export const routes: Routes = [
  // STEP 1: The landing page. An empty path '' means "the home URL".
  { path: '', component: StudentsPage, title: 'Class of 2028 · GIU Yearbook' },

  // STEP 2: Pages we have NOT designed/built yet use one placeholder page.
  // `data` lets us pass a small piece of information (the title) to it.
  // TIP: When you build the real page, replace `PlaceholderPage` with it.
  { path: 'teachers', component: PlaceholderPage, data: { title: 'Teachers & Staff' } },
  { path: 'gallery', component: PlaceholderPage, data: { title: 'Gallery' } },
  {
    path: 'login',
    loadComponent: () => import('./pages/login-page/login-page').then((page) => page.LoginPage),
    title: 'Student login · GIU Yearbook',
  },
  {
    path: 'profile',
    loadComponent: () => import('./pages/profile-page/profile-page').then((page) => page.ProfilePage),
    canActivate: [authGuard],
    // Lab 7, Step 17: leaving with unsaved changes asks first.
    canDeactivate: [unsavedChangesGuard],
    title: 'My profile · GIU Yearbook',
  },

  // STEP 3: `:id` is a route PARAMETER. /students/3 and /students/7 both
  // match this route. The profile uses the ID to read from the store.
  { path: 'students/:id', component: StudentProfile, title: 'Student story · GIU Yearbook' },

  // STEP 4: Wildcard. Any unknown URL goes back to the home page.
  // COMMON MISTAKE: this MUST be last. Routes are matched top to bottom.
  { path: '**', redirectTo: '' },
];
