import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  BehaviorSubject,
  distinctUntilChanged,
  filter,
  map,
  shareReplay,
  take,
  forkJoin,
} from 'rxjs';
import { environment } from 'src/environments/environment';
import { Employee } from '../../shared/models/employee.model';
import { Suggestion } from '../../shared/models/suggestion.model';

interface SampleData {
  employees: Employee[];
  suggestions: Suggestion[];
}
type Comment = { id: string; suggestionId: string; author: string; text: string; date: string };

const COMMENTS_KEY = 'msk-comments';
const VIEWS_KEY = 'msk-saved-views';

@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly url = 'assets/sample-data.json';
  private readonly apiBase = (environment as any).apiBase?.trim?.() || '';

  // In-memory stores (kept, so the rest of your app is unchanged)
  private employeesSubject = new BehaviorSubject<Employee[] | null>(null);
  private suggestionsSubject = new BehaviorSubject<Suggestion[] | null>(null);
  private commentsSubject = new BehaviorSubject<Comment[]>(
    JSON.parse(localStorage.getItem(COMMENTS_KEY) || '[]')
  );

  constructor(private http: HttpClient) {}

  // One-time asset load (shared across subscribers) — used only when apiBase is empty
  private initialLoad$ = this.http.get<SampleData>(this.url).pipe(shareReplay(1));

  /** Ensure base data is loaded into subjects.
   *  - If apiBase set → load from API once and seed subjects
   *  - Else → original assets load
   */
  private ensureLoaded() {
    if (this.employeesSubject.value && this.suggestionsSubject.value) return;

    if (this.apiBase) {
      // API mode
      forkJoin({
        employees: this.http.get<Employee[]>(`${this.apiBase}/employees`),
        suggestions: this.http.get<Suggestion[]>(`${this.apiBase}/suggestions`),
      })
        .pipe(take(1))
        .subscribe({
          next: ({ employees, suggestions }) => {
            this.employeesSubject.next(employees);
            // keep your newest-first sort so UI remains identical
            const sorted = [...suggestions].sort((a, b) =>
              (b.dateCreated ?? '').localeCompare(a.dateCreated ?? '')
            );
            this.suggestionsSubject.next(sorted);

            // soft cache for dialogs/quick reloads
            try {
              localStorage.setItem('msk-employees-cache', JSON.stringify(employees));
              localStorage.setItem('msk-suggestions-cache', JSON.stringify(sorted));
            } catch {}
            console.log('[DataService] loaded from API:', {
              employees: employees.length,
              suggestions: sorted.length,
            });
          },
          error: (err) => console.error('[DataService] API load failed', err),
        });
      return;
    }

    // Assets fallback (your original path)
    this.initialLoad$.pipe(take(1)).subscribe({
      next: ({ employees, suggestions }) => {
        this.employeesSubject.next(employees);
        const sorted = [...suggestions].sort((a, b) =>
          (b.dateCreated ?? '').localeCompare(a.dateCreated ?? '')
        );
        this.suggestionsSubject.next(sorted);
        try {
          localStorage.setItem('msk-employees-cache', JSON.stringify(employees));
          localStorage.setItem('msk-suggestions-cache', JSON.stringify(sorted));
        } catch {}
        console.log('[DataService] loaded from assets:', {
          employees: employees.length,
          suggestions: sorted.length,
        });
      },
      error: (err) => console.error('[DataService] FAILED to load assets/sample-data.json', err),
    });
  }

  // Employees stream (unchanged signature)
  employees$() {
    this.ensureLoaded();
    return this.employeesSubject.asObservable().pipe(
      filter((v): v is Employee[] => v !== null),
      distinctUntilChanged()
    );
  }

  // Suggestions stream (unchanged signature)
  suggestions$() {
    this.ensureLoaded();
    return this.suggestionsSubject.asObservable().pipe(
      filter((v): v is Suggestion[] => v !== null),
      distinctUntilChanged()
    );
  }

  // ---------------- Comments (keep local for now to avoid UI changes) ----------------
  comments$(suggestionId: string) {
    return this.commentsSubject.asObservable().pipe(
      map((list) => list.filter((c) => c.suggestionId === suggestionId))
    );
  }

  addComment(suggestionId: string, text: string, author = 'admin@company.com') {
    const c: Comment = {
      id: crypto.randomUUID(),
      suggestionId,
      author,
      text,
      date: new Date().toISOString(),
    };
    const next = [...this.commentsSubject.value, c];
    this.commentsSubject.next(next);
    localStorage.setItem(COMMENTS_KEY, JSON.stringify(next));
    return next;
  }

  // ---------------- Suggestion CRUD (API-first when apiBase set) ----------------

  /** Upsert (kept for compatibility; not used by UI directly) */
  upsertSuggestion(s: Suggestion) {
    this.ensureLoaded();
    const list = this.suggestionsSubject.value;
    if (!list) return null;
    const idx = list.findIndex((x) => x.id === s.id);
    const next = [...list];
    if (idx >= 0) next[idx] = { ...next[idx], ...s, dateUpdated: new Date().toISOString() };
    else next.unshift(s);
    this.suggestionsSubject.next(next);
    return s;
  }

  /** Patch a suggestion by id */
  updateSuggestion(id: string, patch: Partial<Suggestion>) {
    this.ensureLoaded();

    if (this.apiBase) {
      // Send only fields your API accepts (status/priority/description/notes)
      const dto: any = {
        status: patch.status ?? undefined,
        priority: patch.priority ?? undefined,
        description: patch.description ?? undefined,
        notes: patch.notes ?? undefined,
      };
      return this.http
        .patch<Suggestion>(`${this.apiBase}/suggestions/${id}`, dto)
        .pipe(take(1))
        .subscribe({
          next: (updated) => {
            const list = this.suggestionsSubject.value || [];
            const idx = list.findIndex((x) => x.id === id);
            if (idx === -1) return;
            const next = [...list];
            next[idx] = updated;
            this.suggestionsSubject.next(next);
          },
          error: (err) => console.error('[DataService] API update failed', err),
        });
    }

    // Fallback (original behavior)
    const list = this.suggestionsSubject.value;
    if (!list) return null;
    const idx = list.findIndex((x) => x.id === id);
    if (idx === -1) return null;
    const updated: Suggestion = {
      ...list[idx],
      ...patch,
      dateUpdated: new Date().toISOString(),
    };
    const next = [...list];
    next[idx] = updated;
    this.suggestionsSubject.next(next);
    return updated;
  }

  /** Create a new suggestion */
  addSuggestion(input: {
    employeeId: string;
    type: 'exercise' | 'equipment' | 'behavioural' | 'lifestyle';
    priority: 'low' | 'medium' | 'high';
    description: string;
    status?: 'pending' | 'in_progress' | 'completed' | 'dismissed' | 'overdue';
    notes?: string;
  }) {
    this.ensureLoaded();

    if (this.apiBase) {
      // API’s create DTO: employeeId, type, priority, description, notes
      const body = {
        employeeId: input.employeeId,
        type: input.type,
        priority: input.priority,
        description: input.description,
        notes: input.notes ?? null,
      };
      return this.http
        .post<Suggestion>(`${this.apiBase}/suggestions`, body)
        .pipe(take(1))
        .subscribe({
          next: (created) => {
            const list = this.suggestionsSubject.value || [];
            const next = [created, ...list];
            this.suggestionsSubject.next(next);
          },
          error: (err) => console.error('[DataService] API create failed', err),
        });
    }

    // Fallback to local (original behavior)
    const now = new Date().toISOString();
    const newSuggestion: Suggestion = {
      id: globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2),
      employeeId: input.employeeId,
      type: input.type,
      description: input.description,
      status: input.status ?? 'pending',
      priority: input.priority,
      source: 'admin',
      dateCreated: now,
      dateUpdated: now,
      notes: input.notes ?? '',
    };
    const current = this.suggestionsSubject.value;
    if (!current) return null;
    const next = [newSuggestion, ...current];
    this.suggestionsSubject.next(next);
    return newSuggestion;
  }

  /** Delete by id */
  deleteSuggestion(id: string) {
    this.ensureLoaded();

    if (this.apiBase) {
      return this.http
        .delete(`${this.apiBase}/suggestions/${id}`, { responseType: 'text' })
        .pipe(take(1))
        .subscribe({
          next: () => {
            const list = this.suggestionsSubject.value || [];
            const next = list.filter((s) => s.id !== id);
            this.suggestionsSubject.next(next);
          },
          error: (err) => console.error('[DataService] API delete failed', err),
        });
    }

    // Local fallback
    const list = this.suggestionsSubject.value;
    if (!list) return false;
    const next = list.filter((s) => s.id !== id);
    const changed = next.length !== list.length;
    if (changed) this.suggestionsSubject.next(next);
    return changed;
  }

  // ---------------- Saved views (unchanged; stays local) ----------------
  listViews(): { id: string; name: string; payload: any }[] {
    return JSON.parse(localStorage.getItem(VIEWS_KEY) || '[]');
  }

  saveView(name: string, payload: any) {
    const views = this.listViews();
    const id = crypto.randomUUID();
    const next = [...views, { id, name, payload }];
    localStorage.setItem(VIEWS_KEY, JSON.stringify(next));
    return { id, name, payload };
  }

  deleteView(id: string) {
    const views = this.listViews().filter((v) => v.id !== id);
    localStorage.setItem(VIEWS_KEY, JSON.stringify(views));
  }

  getView(id: string) {
    return this.listViews().find((v) => v.id === id) ?? null;
  }
}
