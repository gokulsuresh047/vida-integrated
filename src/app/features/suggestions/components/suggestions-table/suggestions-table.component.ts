import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, } from '@angular/core';
import { SuggestionsFacadeService } from '../../state/suggestions-facade.service';

export type SuggestionStatus =  | 'pending'  | 'in_progress'  | 'completed'  | 'dismissed'  | 'overdue';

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
export class SuggestionsTableComponent {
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

  // Selection state (row ids)
  readonly selection = new Set<string>();

  constructor(private facade: SuggestionsFacadeService) {
    console.log(this.rows);
  }

  // Selection helpers
  isAllSelected(): boolean {
    return this.rows.length > 0 && this.selection.size === this.rows.length;
  }

  isSomeSelected(): boolean {
    return this.selection.size > 0 && this.selection.size < this.rows.length;
  }

  toggleAll(checked: boolean): void {
    this.selection.clear();
    if (checked) this.rows.forEach((r) => this.selection.add(r.id));
  }

  toggleRow(row: SuggestionRow): void {
    this.selection.has(row.id) ? this.selection.delete(row.id) : this.selection.add(row.id);
  }

  // Inline updates (status/priority)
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

  // Bulk actions on selected rows
  bulkUpdate(status: 'completed' | 'dismissed'): void {
    const ids = Array.from(this.selection);
    if (!ids.length) return;
    ids.forEach((id) => this.facade.updateStatus(id, status));
    this.selection.clear();
  }

  clearSelection(): void {
    this.selection.clear();
  }

  // Guard row click when interacting with controls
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

  // TrackBy for table rows
  trackById(_: number, r: SuggestionRow) {
    return r.id;
  }
}
