import { Injectable } from '@angular/core';
import { combineLatest, map, shareReplay } from 'rxjs';
import { DataService } from 'src/app/core/services/data.service';
import { SuggestionPriority, SuggestionRow, SuggestionStatus, } from '../components/suggestions-table/suggestions-table.component';


export interface DashboardAnalytics {
  total: number;
  active: number;
  completed: number;
  pending: number;
  inProgress: number;
  dismissed: number;
  overdue: number;
  completionRate: number; // 0..1
  last30: number;
}
@Injectable({ providedIn: 'root' })


export class SuggestionsFacadeService {
  // Base streams (ensure DataService bootstraps data)
  private readonly employees$ = this.data.employees$();
  private readonly suggestions$ = this.data.suggestions$();

  // Table rows: suggestions joined with employees, newest first
  readonly rows$ = combineLatest([this.suggestions$, this.employees$]).pipe(
    map(([suggestions, employees]) => {
      const empById = new Map(employees.map((e) => [e.id, e]));
      const rows: SuggestionRow[] = suggestions.map((s) => {
        const emp = empById.get(s.employeeId);
        return {
          id: s.id,
          description: s.description,
          type: s.type,
          employeeId: s.employeeId,
          employeeName: emp?.name ?? 'Unknown',
          department: emp?.department ?? '—',
          status: s.status,
          priority: s.priority,
          source: s.source,
          dateCreated: s.dateCreated,
          dateUpdated: s.dateUpdated,
          dateCompleted: (s as any).dateCompleted,
          notes: s.notes,
        };
      });
      return rows.sort((a, b) => b.dateCreated.localeCompare(a.dateCreated));
    }),
    shareReplay(1)
  );

  // Derived KPIs for quick stats
  readonly kpis$ = this.rows$.pipe(
    map((rows) => ({
      submitted: rows.length,
      inProgress: rows.filter((r) => r.status === 'in_progress').length,
      completed: rows.filter((r) => r.status === 'completed').length,
    })),
    shareReplay(1)
  );

  // suggestions-facade.service.ts
readonly analytics$ = this.rows$.pipe(
    map(rows => {
      const total = rows.length;
      const completed   = rows.filter(r => r.status === 'completed').length;
      const inProgress  = rows.filter(r => r.status === 'in_progress').length;
      const pending     = rows.filter(r => r.status === 'pending').length;
      const dismissed   = rows.filter(r => r.status === 'dismissed').length;
      const overdue     = rows.filter(r => r.status === 'overdue').length;
      const active      = total - completed - dismissed;
      const completionRate = total ? completed / total : 0;

      const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const last30 = rows.filter(r => new Date(r.dateCreated).getTime() >= since).length;

      return {
        total, active, completed, pending, inProgress, dismissed, overdue,
        completionRate, last30
      } as const;
    }),
    shareReplay(1)
  );


  constructor(private readonly data: DataService) { }

  // Hook for view lifecycle (kept for symmetry)
  init(): void {
    // Accessing streams triggers DataService.ensureLoaded()
  }

  // Create a new suggestion
  addSuggestion(input: {
    employeeId: string;
    type: 'exercise' | 'equipment' | 'behavioural' | 'lifestyle';
    priority: 'low' | 'medium' | 'high';
    description: string;
    notes?: string;
  }) {
    this.data.addSuggestion(input);
  }

  // Update status (sets dateCompleted when completed)
  updateStatus(id: string, status: SuggestionStatus) {
    const patch: any = { status };
    if (status === 'completed') patch.dateCompleted = new Date().toISOString();
    this.data.updateSuggestion(id, patch);
  }

  // Update priority
  updatePriority(id: string, priority: SuggestionPriority) {
    this.data.updateSuggestion(id, { priority });
  }
}
