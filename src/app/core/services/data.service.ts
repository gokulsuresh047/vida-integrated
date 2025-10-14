import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  BehaviorSubject,
  distinctUntilChanged,
  filter,
  map,
  shareReplay,
  take,
} from 'rxjs';
import { Employee } from '../../shared/models/employee.model';
import { Suggestion } from '../../shared/models/suggestion.model';

interface SampleData {
  employees: Employee[];
  suggestions: Suggestion[];
}
type Comment = {
  id: string;
  suggestionId: string;
  author: string;
  text: string;
  date: string;
};

const COMMENTS_KEY = 'msk-comments';
const VIEWS_KEY = 'msk-saved-views';

@Injectable({ providedIn: 'root' })
export class DataService {
  private readonly url = 'assets/sample-data.json';

  // In-memory stores
  private employeesSubject = new BehaviorSubject<Employee[] | null>(null);
  private suggestionsSubject = new BehaviorSubject<Suggestion[] | null>(null);
  private commentsSubject = new BehaviorSubject<Comment[]>(
    JSON.parse(localStorage.getItem(COMMENTS_KEY) || '[]')
  );

  constructor(private http: HttpClient) {
    // Migrate any old saved-views key to the current one (runs once, no-throw)
    try {
      this.migrateLegacyViewsOnce();
    } catch {
      // ignore migration errors
    }
  }

  // One-time asset load (shared across subscribers)
  private initialLoad$ = this.http.get<SampleData>(this.url).pipe(shareReplay(1));

  // Ensure base data is loaded into subjects
  private ensureLoaded() {
    if (this.employeesSubject.value && this.suggestionsSubject.value) return;
    this.initialLoad$.pipe(take(1)).subscribe({
      next: ({ employees, suggestions }) => {
        this.employeesSubject.next(employees);
        this.suggestionsSubject.next(suggestions);
        try {
          localStorage.setItem('msk-employees-cache', JSON.stringify(employees));
          localStorage.setItem('msk-suggestions-cache', JSON.stringify(suggestions));
        } catch (err) {
          console.warn('Local cache write failed', err);
        }
        console.log('[DataService] loaded from assets:', {
          employees: employees.length,
          suggestions: suggestions.length,
        });
      },
      error: (err) => {
        console.error('[DataService] FAILED to load assets/sample-data.json', err);
      },
    });
  }

  // Employees stream (emits only after load)
  employees$() {
    this.ensureLoaded();
    return this.employeesSubject.asObservable().pipe(
      filter((v): v is Employee[] => v !== null),
      distinctUntilChanged()
    );
  }

  // Suggestions stream (emits only after load)
  suggestions$() {
    this.ensureLoaded();
    return this.suggestionsSubject.asObservable().pipe(
      filter((v): v is Suggestion[] => v !== null),
      distinctUntilChanged()
    );
  }

  // Comments for a suggestion
  comments$(suggestionId: string) {
    return this.commentsSubject.asObservable().pipe(
      map((list) => list.filter((c) => c.suggestionId === suggestionId))
    );
  }

  // Add a comment (persists to localStorage)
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

  // Upsert a suggestion (optimistic, in-memory)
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

  // Patch a suggestion by id
  updateSuggestion(id: string, patch: Partial<Suggestion>) {
    this.ensureLoaded();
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

  // Create a new suggestion
  addSuggestion(input: {
    employeeId: string;
    type: 'exercise' | 'equipment' | 'behavioural' | 'lifestyle';
    priority: 'low' | 'medium' | 'high';
    description: string;
    status?: 'pending' | 'in_progress' | 'completed' | 'dismissed' | 'overdue';
    notes?: string;
  }) {
    this.ensureLoaded();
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

  // Delete a suggestion by id
  deleteSuggestion(id: string) {
    this.ensureLoaded();
    const list = this.suggestionsSubject.value;
    if (!list) return false;
    const next = list.filter((s) => s.id !== id);
    if (next.length === list.length) return false;
    this.suggestionsSubject.next(next);
    return true;
  }

  // -------------------------
  // Saved views (centralized)
  // -------------------------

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

  private migrateLegacyViewsOnce() {
    const LEGACY = 'msk_saved_views';
    const legacyRaw = localStorage.getItem(LEGACY);
    if (!legacyRaw) return;

    const legacy: Array<{ id: string; name: string; filters: any }> = JSON.parse(legacyRaw);
    const existing = this.listViews();
    const existingIds = new Set(existing.map(v => v.id));

    const merged = [
      ...existing,
      ...legacy
        .filter(v => !existingIds.has(v.id))
        .map(v => ({ id: v.id, name: v.name, payload: v.filters })),
    ];

    localStorage.setItem(VIEWS_KEY, JSON.stringify(merged));
    localStorage.removeItem(LEGACY);
  }
}
