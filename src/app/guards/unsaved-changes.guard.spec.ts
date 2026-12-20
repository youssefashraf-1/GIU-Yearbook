/* =====================================================================
   FILE: src/app/guards/unsaved-changes.guard.spec.ts
   LEVEL: UNIT test of a canDeactivate guard. window.confirm is faked
          with vi.spyOn, so no dialog ever opens.
   ===================================================================== */
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { HasUnsavedChanges, unsavedChangesGuard } from './unsaved-changes.guard';

describe('unsavedChangesGuard', () => {
  function runGuard(page: HasUnsavedChanges) {
    const route = {} as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;
    return unsavedChangesGuard(page, route, state, state);
  }

  afterEach(() => vi.restoreAllMocks());

  it('lets the student leave without asking when nothing is unsaved', () => {
    const confirm = vi.spyOn(globalThis, 'confirm');

    expect(runGuard({ hasUnsavedChanges: () => false })).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('asks first, and stays when the student cancels', () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(false);

    expect(runGuard({ hasUnsavedChanges: () => true })).toBe(false);
  });

  it('leaves when the student confirms', () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);

    expect(runGuard({ hasUnsavedChanges: () => true })).toBe(true);
  });
});
