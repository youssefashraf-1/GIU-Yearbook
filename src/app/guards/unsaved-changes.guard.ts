/* =====================================================================
   FILE: src/app/guards/unsaved-changes.guard.ts
   WHAT: A guard the router runs BEFORE it LEAVES a page (Lab 7, Step 17).
   WHY:  The story editor keeps unsaved text only in memory. Clicking a
         header link would throw it away without a word.
   ===================================================================== */
import { CanDeactivateFn } from '@angular/router';

/** Any page that can say "I have changes that are not saved yet". */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  // Nothing to lose: let the router go. Otherwise ask the student.
  !component.hasUnsavedChanges() ||
  globalThis.confirm('You have unsaved changes. Leave this page and lose them?');
