/* =====================================================================
   FILE: src/app/components/paginator/paginator.spec.ts
   LEVEL: UNIT test of a component (same style as the lecture's Counter).
   WHAT: The paginator has no dependencies, so nothing is faked: only
         setInput, a click, and the DOM.
   ===================================================================== */
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Paginator } from './paginator';

describe('Paginator', () => {
  let fixture: ComponentFixture<Paginator>;
  let el: HTMLElement;
  let emitted: number[];

  // Render the paginator for a given page and lastPage, and record every pageChange.
  async function render(page: number, lastPage: number): Promise<void> {
    fixture = TestBed.createComponent(Paginator);
    el = fixture.nativeElement;
    emitted = [];
    fixture.componentInstance.pageChange.subscribe((p) => emitted.push(p));
    // Both inputs are input.required(): set them BEFORE the first render.
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('lastPage', lastPage);
    await fixture.whenStable();
  }

  const buttons = () => Array.from(el.querySelectorAll('.pager__btn')) as HTMLButtonElement[];
  const labels = () =>
    Array.from(el.querySelectorAll('.pager__btn, .pager__gap')).map((n) => n.textContent?.trim());

  beforeEach(() => TestBed.configureTestingModule({ imports: [Paginator] }));

  it('shows nothing when there is only one page', async () => {
    await render(1, 1);
    expect(el.querySelector('.pager')).toBeNull();
  });

  it('shows every page number when there are few pages', async () => {
    await render(1, 4);
    expect(labels()).toEqual(['Previous', '1', '2', '3', '4', 'Next']);
  });

  it('shortens a long list with gaps around the current page', async () => {
    await render(6, 20);
    expect(labels()).toEqual(['Previous', '1', '…', '5', '6', '7', '…', '20', 'Next']);
  });

  it('marks the current page', async () => {
    await render(2, 4);
    const current = el.querySelector('.pager__btn--active');
    expect(current?.textContent?.trim()).toBe('2');
    expect(current?.getAttribute('aria-current')).toBe('page');
  });

  it('disables Previous on the first page and Next on the last page', async () => {
    await render(1, 4);
    expect(buttons()[0].disabled).toBe(true);
    expect(buttons().at(-1)!.disabled).toBe(false);

    await render(4, 4);
    expect(buttons()[0].disabled).toBe(false);
    expect(buttons().at(-1)!.disabled).toBe(true);
  });

  it('emits the page the user clicks', async () => {
    await render(1, 4);
    buttons().find((b) => b.textContent?.trim() === '3')!.click();
    expect(emitted).toEqual([3]);
  });

  it('emits the next and previous page', async () => {
    await render(2, 4);
    buttons().at(-1)!.click(); // Next
    buttons()[0].click(); // Previous
    expect(emitted).toEqual([3, 1]);
  });

  it('does not emit when the current page is clicked again', async () => {
    await render(2, 4);
    buttons().find((b) => b.textContent?.trim() === '2')!.click();
    expect(emitted).toEqual([]);
  });
});
