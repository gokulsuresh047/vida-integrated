import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { SuggestionsFacadeService } from '../../state/suggestions-facade.service';

export type SuggestionStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'dismissed'
  | 'overdue';

export type SuggestionPriority = 'low' | 'medium' | 'high';

export interface SuggestionRow {
  id: string;
  description: string;
  type: 'exercise' | 'equipment' | 'behavioural' | 'lifestyle';
  employeeId: string;
  employeeName: string;
  department: string;
  status: SuggestionStatus;
  priority: SuggestionPriority;
  source: 'vida' | 'admin';
  dateCreated: string;
  dateUpdated: string;
  dateCompleted?: string;
  notes?: string;
}

@Component({
  selector: 'app-suggestions-table',
  templateUrl: './suggestions-table.component.html',
  styleUrls: ['./suggestions-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuggestionsTableComponent implements OnChanges {
  // Table input/output
  @Input() rows: SuggestionRow[] = [];
  @Output() rowClick = new EventEmitter<SuggestionRow>();

  // Columns to render
  displayedColumns: string[] = [
    'select',
    'description',
    'employeeName',
    'status',
    'priority',
    'source',
    'dateCreated',
    'dateUpdated',
  ];

  // Selection state (row ids) — persists across pages
  readonly selection = new Set<string>();

  // Pagination state
  pageSizeOptions = [10, 25, 50, 100];
  pageSize = 10;
  pageIndex = 0;

  constructor(private facade: SuggestionsFacadeService) {}

  ngOnChanges(_: SimpleChanges): void {
    // Clamp page index when data changes (e.g., filter or shrink)
    const maxPageIndex = Math.max(
      0,
      Math.ceil(this.rows.length / this.pageSize) - 1
    );
    if (this.pageIndex > maxPageIndex) this.pageIndex = maxPageIndex;
  }

  // Current page slice (dataSource for the table)
  get pagedRows(): SuggestionRow[] {
    const start = this.pageIndex * this.pageSize;
    return this.rows.slice(start, start + this.pageSize);
  }

  // Paginator event
  onPage(e: PageEvent) {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
  }

  // ===== Selection helpers (operate on the VISIBLE PAGE for header checkbox) =====
  private pageSelectedCount(): number {
    const set = this.selection;
    return this.pagedRows.reduce((acc, r) => acc + (set.has(r.id) ? 1 : 0), 0);
  }

  isAllSelected(): boolean {
    const visible = this.pagedRows;
    return visible.length > 0 && this.pageSelectedCount() === visible.length;
  }

  isSomeSelected(): boolean {
    const count = this.pageSelectedCount();
    return count > 0 && count < this.pagedRows.length;
  }

  toggleAll(checked: boolean): void {
    const visible = this.pagedRows;
    if (checked) {
      visible.forEach((r) => this.selection.add(r.id));
    } else {
      visible.forEach((r) => this.selection.delete(r.id));
    }
  }

  toggleRow(row: SuggestionRow): void {
    this.selection.has(row.id)
      ? this.selection.delete(row.id)
      : this.selection.add(row.id);
  }

  // ===== Inline updates (status/priority) — unchanged behavior =====
  updateStatus(row: SuggestionRow, status: string): void {
    if (!status) return;
    const next = status as SuggestionStatus;
    if (row.status === next) return;
    this.facade.updateStatus(row.id, next);
  }

  updatePriority(row: SuggestionRow, priority: string): void {
    if (!priority) return;
    const next = priority as SuggestionPriority;
    if (row.priority === next) return;
    this.facade.updatePriority(row.id, next);
  }

  // ===== Bulk actions on selected rows — unchanged behavior =====
  bulkUpdate(status: 'completed' | 'dismissed'): void {
    const ids = Array.from(this.selection);
    if (!ids.length) return;
    ids.forEach((id) => this.facade.updateStatus(id, status));
    this.selection.clear();
  }

  clearSelection(): void {
    this.selection.clear();
  }

  // Guard row click when interacting with controls — unchanged
  onRowClick(row: SuggestionRow, ev?: Event): void {
    const target = ev?.target as HTMLElement | undefined;
    if (
      target &&
      (target.closest('mat-checkbox') ||
        target.closest('mat-select') ||
        target.closest('.no-row-open'))
    ) {
      return;
    }
    this.rowClick.emit(row);
  }

  // TrackBy helper (kept as-is for potential use)
  trackById(_: number, r: SuggestionRow) {
    return r.id;
  }
}
