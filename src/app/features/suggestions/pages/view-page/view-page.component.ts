// ============================================================================
// Imports
// ============================================================================
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormControl } from '@angular/forms';
import {
  BehaviorSubject,
  Subject,
  combineLatest,
  map,
  pairwise,
  startWith,
  takeUntil,
} from 'rxjs';
import { MatDrawer } from '@angular/material/sidenav';
import { MatDialog } from '@angular/material/dialog';

import { SuggestionsFacadeService } from '../../state/suggestions-facade.service';
import { CreateSuggestionDialogComponent } from '../../components/create-suggestion-dialog/create-suggestion-dialog.component';
import {
  SuggestionPriority,
  SuggestionRow,
  SuggestionStatus,
} from '../../components/suggestions-table/suggestions-table.component';
import { DataService } from 'src/app/core/services/data.service';

// ============================================================================
// Local Types & Interfaces
// ============================================================================
interface SavedView {
  id: string;
  name: string;
  filters: {
    search: string;
    status: 'all' | SuggestionStatus;
    type: string;
    priority: string;
  };
}


type AdvFilters = {
  type: string;
  priority: string;
  dateCreated?: { from: Date | null; to: Date | null };
  dateUpdated?: { from: Date | null; to: Date | null };
};

// ============================================================================
// Defaults & Normalizers (Advanced Filters)
// ============================================================================
const DEFAULT_ADV_FILTERS: AdvFilters = {
  type: 'all',
  priority: 'all',
  dateCreated: { from: null, to: null },
  dateUpdated: { from: null, to: null },
};


function normalizeAdvancedFilters(input?: Partial<AdvFilters>): AdvFilters {
  const f = input ?? {};
  return {
    type: f.type ?? DEFAULT_ADV_FILTERS.type,
    priority: f.priority ?? DEFAULT_ADV_FILTERS.priority,
    dateCreated: {
      from: f.dateCreated?.from ?? null,
      to: f.dateCreated?.to ?? null,
    },
    dateUpdated: {
      from: f.dateUpdated?.from ?? null,
      to: f.dateUpdated?.to ?? null,
    },
  };
}

// ============================================================================
// Date Utilities
// ============================================================================
const toDate = (v: any): Date | null =>
  v instanceof Date ? v : v ? new Date(v) : null;

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const endOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};

const withinRange = (
  dateLike: any,
  from?: Date | null,
  to?: Date | null
): boolean => {
  const d = toDate(dateLike);
  if (!d) return false;
  const t = d.getTime();
  if (from) {
    const f = startOfDay(from).getTime();
    if (t < f) return false;
  }
  if (to) {
    const e = endOfDay(to).getTime();
    if (t > e) return false;
  }
  return true;
};

const pickDate = (row: any, keys: string[]): any => {
  for (const k of keys) if (row && row[k] != null) return row[k];
  return null;
};

// ============================================================================
// Component
// ============================================================================
@Component({
  selector: 'app-suggestions-view-page',
  templateUrl: './view-page.component.html',
  styleUrls: ['./view-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewPageComponent implements OnInit, OnDestroy {
  @ViewChild('detailsDrawer', { static: false }) drawer?: MatDrawer;
  hpExpanded = false;


  private destroy$ = new Subject<void>();

  constructor(
    public facade: SuggestionsFacadeService,
    private dialog: MatDialog,
    private data: DataService
  ) {}

  ngOnInit(): void {
    this.facade.init();
let hpExpanded = false;

    this.kpis$
      .pipe(startWith(undefined as any), pairwise(), takeUntil(this.destroy$))
      .subscribe(([prev, curr]) => {
        if (!curr) return;
        if (!prev) {
          this.lastKpi = {
            submitted: curr.submitted,
            inProgress: curr.inProgress,
            completed: curr.completed,
          };
          this.kpiDelta = { submitted: 0, inProgress: 0, completed: 0 };
          return;
        }
        this.kpiDelta = {
          submitted: curr.submitted - prev.submitted,
          inProgress: curr.inProgress - prev.inProgress,
          completed: curr.completed - prev.completed,
        };
        this.lastKpi = {
          submitted: curr.submitted,
          inProgress: curr.inProgress,
          completed: curr.completed,
        };
      });

    // initial UI state
    this.search.setValue('');
    this.status.setValue('all');

    // initialize saved views from service (after migration)
    this.refreshSavedViews();
    this.selectedViewId = null;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Facade streams
  private readonly allRows$ = this.facade.rows$;
  readonly kpis$ = this.facade.kpis$;

  // UI toggles
  showSearch = false;
  showFilters = false;

  // Toolbar filters
  search = new FormControl<string>('', { nonNullable: true });
  status = new FormControl<'all' | SuggestionStatus>('all', { nonNullable: true });

  // Advanced filters
  private readonly advFilters$ = new BehaviorSubject<AdvFilters>(DEFAULT_ADV_FILTERS);

  // Filtered rows for the table
  readonly rows$ = combineLatest([
    this.allRows$,
    this.search.valueChanges.pipe(startWith(this.search.value)),
    this.status.valueChanges.pipe(startWith(this.status.value)),
    this.advFilters$,
  ]).pipe(
    map(([rows, search, status, adv]) => {
      const q = (search || '').trim().toLowerCase();
      let out = rows;

      if (q) {
        out = out.filter(
          (r) =>
            r.description.toLowerCase().includes(q) ||
            r.employeeName.toLowerCase().includes(q)
        );
      }
      if (status !== 'all') out = out.filter((r) => r.status === status);
      if (adv?.type && adv.type !== 'all') out = out.filter((r) => r.type === adv.type);
      if (adv?.priority && adv.priority !== 'all') {
        out = out.filter((r) => r.priority === (adv.priority as SuggestionPriority));
      }

      if (adv?.dateCreated?.from || adv?.dateCreated?.to) {
        const from = adv.dateCreated?.from ?? null;
        const to = adv.dateCreated?.to ?? null;
        out = out.filter((r) =>
          withinRange(
            pickDate(r, ['createdAt', 'created', 'created_on', 'dateCreated']),
            from,
            to
          )
        );
      }

      if (adv?.dateUpdated?.from || adv?.dateUpdated?.to) {
        const from = adv.dateUpdated?.from ?? null;
        const to = adv.dateUpdated?.to ?? null;
        out = out.filter((r) =>
          withinRange(
            pickDate(r, ['updatedAt', 'updated', 'updated_on', 'dateUpdated']),
            from,
            to
          )
        );
      }

      return out;
    })
  );

  // High-priority employees
  readonly highPriority$ = this.allRows$.pipe(
    map((rows) => {
      const byEmp = new Map<string, { name: string; dept: string; count: number }>();
      rows.forEach((r) => {
        if (r.priority === 'high' && (r.status === 'pending' || r.status === 'in_progress')) {
          const curr =
            byEmp.get(r.employeeId) ?? { name: r.employeeName, dept: r.department, count: 0 };
          curr.count++;
          byEmp.set(r.employeeId, curr);
        }
      });
      return Array.from(byEmp.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    })
  );

  // KPI deltas
  kpiDelta: Partial<Record<'submitted' | 'inProgress' | 'completed', number>> = {};
  private lastKpi?: { submitted: number; inProgress: number; completed: number };

  // -------------------------
  // Saved views (via service)
  // -------------------------
  savedViews: SavedView[] = [];
  selectedViewId: string | null = null;

  private refreshSavedViews() {
    const items = this.data.listViews(); // { id, name, payload }
    this.savedViews = items.map((v) => ({
      id: v.id,
      name: v.name,
      filters: v.payload,
    }));
  }

  saveCurrentView() {
    const payload = {
      search: this.search.value,
      status: this.status.value,
      type: this.advFilters$.value.type,
      priority: this.advFilters$.value.priority,
    };
    const saved = this.data.saveView(`View ${new Date().toLocaleString()}`, payload);
    this.refreshSavedViews();
    this.selectedViewId = saved.id;
  }

  onSelectView(id: string) {
    this.selectedViewId = id;
    const v = this.data.getView(id);
    if (!v) return;
    const f = v.payload as SavedView['filters'];
    this.search.setValue(f.search);
    this.status.setValue(f.status);
    this.advFilters$.next({ type: f.type, priority: f.priority });
  }

  deleteSelectedView() {
    if (!this.selectedViewId) return;
    this.data.deleteView(this.selectedViewId);
    this.refreshSavedViews();
    this.selectedViewId = this.savedViews[0]?.id ?? null;
  }

  // Drawer wiring
  private readonly selectedId$ = new BehaviorSubject<string | null>(null);

  readonly selected$ = combineLatest([this.allRows$, this.selectedId$]).pipe(
    map(([rows, id]) => (id ? rows.find((r) => r.id === id) ?? null : null))
  );

  openDetails(row: SuggestionRow) {
    this.selectedId$.next(row.id);
    queueMicrotask(() => this.drawer?.open());
  }

  closeDetails() {
    this.drawer?.close();
    this.selectedId$.next(null);
  }

  // Inline updates
  onStatusChange(e: { id: string; status: SuggestionStatus }) {
    this.facade.updateStatus(e.id, e.status);
  }

  onPriorityChange(e: { id: string; priority: SuggestionPriority }) {
    this.facade.updatePriority(e.id, e.priority);
  }

  // Toolbar toggles
  toggleSearch() {
    this.showSearch = !this.showSearch;
  }
  toggleFilters() {
    this.showFilters = !this.showFilters;
  }

  // Advanced filters from child
  applyAdvancedFilters(filters: AdvFilters | undefined) {
    this.advFilters$.next(normalizeAdvancedFilters(filters));
  }

  // New suggestion dialog
  openNewSuggestion() {
    const ref = this.dialog.open(CreateSuggestionDialogComponent, {
      width: '640px',
      autoFocus: true,
      restoreFocus: true,
      disableClose: true,
    });
    ref.afterClosed().subscribe((payload) => {
      if (!payload) return;
      this.facade.addSuggestion(payload);
    });
  }
}
