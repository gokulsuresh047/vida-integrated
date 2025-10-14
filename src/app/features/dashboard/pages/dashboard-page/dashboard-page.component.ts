// src/app/features/dashboard/pages/dashboard-page/dashboard-page.component.ts
import { Component, ChangeDetectionStrategy, ElementRef, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';

import { AssessmentCard, ASSESSMENT_CARDS } from 'src/app/shared/models/assesments.data';
import { SuggestionsFacadeService, DashboardAnalytics } from 'src/app/features/suggestions/state/suggestions-facade.service';


@Component({
  selector: 'app-dashboard-page',
  templateUrl: './dashboard-page.component.html',
  styleUrls: ['./dashboard-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})


export class DashboardPageComponent {
  percentStr(v: number | null | undefined): string {
  const n = typeof v === 'number' && isFinite(v) ? v : 0;
  // 0..1 -> "68%"
  return `${Math.round(n * 100)}%`;
}
  @ViewChild('rail', { static: true }) rail!: ElementRef<HTMLDivElement>;

  cards: AssessmentCard[] = ASSESSMENT_CARDS;

  // Typed analytics stream for the template
  analytics$: Observable<DashboardAnalytics> = this.facade.analytics$;

  constructor(
    private snack: MatSnackBar,
    private facade: SuggestionsFacadeService
  ) {}

  scroll(dir: 1 | -1) {
    const node = this.rail.nativeElement;
    const step = Math.max(280, node.clientWidth * 0.6);
    node.scrollBy({ left: dir * step, behavior: 'smooth' });
  }

  start(key: string) {
    const title = this.cards.find(c => c.key === key)?.title ?? key;
    this.snack.open(`(Placeholder) Start “${title}”`, 'Close', { duration: 1600 });
  }
}
