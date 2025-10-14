import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { SuggestionsFacadeService } from '../../state/suggestions-facade.service';
import { BehaviorSubject, Subscription } from 'rxjs';

type StatusKey = 'pending' | 'in_progress' | 'completed' | 'dismissed' | 'overdue';

const R_OUTER = 50;             // outer ring radius (viewBox 120)
const R_INNER = 34;             // inner ring radius
const CIRC_OUTER = 2 * Math.PI * R_OUTER;
const CIRC_INNER = 2 * Math.PI * R_INNER;
const DURATION = 600;           // animation duration (ms)
const GAP = 2;                  // gap between outer segments (svg units)
const MIN_SEG = 1.25;           // no gap if slice too small

interface OuterSeg {
  key: StatusKey;
  pct: number;
  value: number;
  len: number;
  rest: number;
  offset: number;
}

interface ViewData {
  total: number;
  by: Record<StatusKey, number>;
  outer: OuterSeg[];
  innerPct: number;  // 0..100
  spinDeg: number;   // donut rotation
}

@Component({
  selector: 'app-suggestions-trend',
  templateUrl: './suggestions-trend.component.html',
  styleUrls: ['./suggestions-trend.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuggestionsTrendComponent implements OnInit, OnDestroy {
  private sub?: Subscription;

  // Render model for the chart
  readonly view$ = new BehaviorSubject<ViewData>({
    total: 0,
    by: { pending: 0, in_progress: 0, completed: 0, dismissed: 0, overdue: 0 },
    outer: [],
    innerPct: 0,
    spinDeg: -90, // start at 12 o’clock
  });

  // Last committed state (animation start)
  private current = {
    by: { pending: 0, in_progress: 0, completed: 0, dismissed: 0, overdue: 0 } as Record<StatusKey, number>,
    innerPct: 0,
    total: 0,
  };

  constructor(private facade: SuggestionsFacadeService) {}

  ngOnInit(): void {
    this.sub = this.facade.rows$.subscribe((rows) => {
      const total = rows.length;
      const by: Record<StatusKey, number> = {
        pending: 0,
        in_progress: 0,
        completed: 0,
        dismissed: 0,
        overdue: 0,
      };
      rows.forEach((r) => {
        (by as any)[r.status] = ((by as any)[r.status] ?? 0) + 1;
      });
      const innerPct = total ? (by.completed / total) * 100 : 0;
      this.animateTo({ by, innerPct, total });
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  // Tween current -> target and stream intermediate frames
  private animateTo(target: { by: Record<StatusKey, number>; innerPct: number; total: number }) {
    const start = this.current;
    const t0 = performance.now();

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / DURATION);
      const e = this.easeInOutCubic(p);

      const total = this.lerp(start.total, target.total, e);
      const byInterp: Record<StatusKey, number> = {
        pending: this.lerp(start.by.pending, target.by.pending, e),
        in_progress: this.lerp(start.by.in_progress, target.by.in_progress, e),
        completed: this.lerp(start.by.completed, target.by.completed, e),
        dismissed: this.lerp(start.by.dismissed, target.by.dismissed, e),
        overdue: this.lerp(start.by.overdue, target.by.overdue, e),
      };
      const innerPct = this.lerp(start.innerPct, target.innerPct, e);

      // small easing rotation back to -90deg
      const spinDeg = -96 + 6 * e;

      this.view$.next(this.computeView(byInterp, innerPct, total, spinDeg));

      if (p < 1) requestAnimationFrame(tick);
      else this.current = { by: target.by, innerPct: target.innerPct, total: target.total };
    };

    requestAnimationFrame(tick);
  }

  // Build SVG-friendly view model (segments + labels)
  private computeView(
    by: Record<StatusKey, number>,
    innerPct: number,
    total: number,
    spinDeg: number
  ): ViewData {
    const keys: StatusKey[] = ['pending', 'in_progress', 'completed', 'dismissed', 'overdue'];
    const tot = Math.max(0, Math.round(total));

    let offset = 0;
    const outer: OuterSeg[] = keys.map((k) => {
      const abs = Math.max(0, by[k]);
      const pct = tot ? (abs / tot) * 100 : 0;
      const rawLen = (pct / 100) * CIRC_OUTER;

      const useGap = rawLen > MIN_SEG ? GAP : 0;
      const len = Math.max(0, rawLen - useGap);
      const rest = Math.max(CIRC_OUTER - len, 0.0001);

      const seg: OuterSeg = {
        key: k,
        pct,
        value: Math.round(abs),
        len,
        rest,
        offset: offset % CIRC_OUTER,
      };
      offset += len + useGap;
      return seg;
    });

    return {
      total: tot,
      by: {
        pending: Math.round(by.pending),
        in_progress: Math.round(by.in_progress),
        completed: Math.round(by.completed),
        dismissed: Math.round(by.dismissed),
        overdue: Math.round(by.overdue),
      },
      outer,
      innerPct: Math.max(0, Math.min(100, innerPct)),
      spinDeg,
    };
  }

  // Math helpers
  private lerp(a: number, b: number, t: number) {
    return a + (b - a) * t;
  }

  private easeInOutCubic(t: number) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
}
