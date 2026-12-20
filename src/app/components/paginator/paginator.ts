/* =====================================================================
   FILE: src/app/components/paginator/paginator.ts
   WHAT: A small "Previous 1 2 3 … 8 Next" control.
   WHY:  It does not know about students at all. It only knows the current
         page and the last page, and it SAYS when the user wants another
         page. The parent decides what to do (here: ask Laravel).
         Same idea as StudentCard: data in with input(), events out with
         output().
   ===================================================================== */
import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-paginator',
  templateUrl: './paginator.html',
  styleUrl: './paginator.css',
})
export class Paginator {
  // STEP 1: Data IN. required = the parent MUST give a value.
  readonly page = input.required<number>();
  readonly lastPage = input.required<number>();

  // STEP 2: Events OUT. The parent listens with (pageChange)="...".
  readonly pageChange = output<number>();

  // STEP 3: Which buttons to show. With 8 pages we show all of them; with
  // 50 pages we show 1 … 6 7 8 … 50 (null = the "…" gap).
  // computed = recalculated only when page or lastPage changes.
  protected readonly pages = computed<(number | null)[]>(() => {
    const last = this.lastPage();
    const current = this.page();

    if (last <= 7) {
      return Array.from({ length: last }, (_, i) => i + 1);
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);
    const pages: (number | null)[] = [1];
    if (start > 2) pages.push(null);
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < last - 1) pages.push(null);
    pages.push(last);
    return pages;
  });

  // STEP 4: Only emit a page that exists and is not the current one.
  protected go(target: number): void {
    if (target >= 1 && target <= this.lastPage() && target !== this.page()) {
      this.pageChange.emit(target);
    }
  }
}
