import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormControl } from '@angular/forms';
import { combineLatest, map, startWith } from 'rxjs';
import { DataService } from 'src/app/core/services/data.service';
import { Employee } from 'src/app/shared/models/employee.model';

export type InviteEmployeesResult = { selectedIds: string[] };

@Component({
  selector: 'app-invite-employees-simple-dialog',
  templateUrl: './invite-employees-simple-dialog.component.html',
  styleUrls: ['./invite-employees-simple-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InviteEmployeesSimpleDialogComponent {
  // live employees stream
  readonly employees$ = this.data.employees$();

  // query + selected ids
  query = new FormControl<string>('', { nonNullable: true });
  selectedIds = new FormControl<string[]>([], { nonNullable: true });

  // filtered suggestions excluding already-selected ids
  readonly suggested$ = combineLatest([
    this.employees$,
    this.query.valueChanges.pipe(startWith(this.query.value))
  ]).pipe(
   map(([list, q]) => {
  const norm = (s: string) =>
    (s || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '') // strip accents
      .toLowerCase();

  const qn = norm(q || '');
  const selected = new Set(this.selectedIds.value);

  const filtered = qn
    ? list.filter(e => norm(e.name).includes(qn))  // ✅ name only
    : list;

  // simple ranking: names that start with query first
  const starts = filtered.filter(e => norm(e.name).startsWith(qn));
  const contains = filtered.filter(e => !starts.includes(e));

  // exclude already-selected and cap list
  return [...starts, ...contains]
    .filter(e => !selected.has(e.id))
    .slice(0, 12);
})

  );

  // read-only selected models for chips
  get selectedModels(): Employee[] {
    const idSet = new Set(this.selectedIds.value);
    let snapshot: Employee[] = [];
    // quick sync snapshot (subscribe-less) by tapping the cache DataService writes
    try {
      snapshot = JSON.parse(localStorage.getItem('msk-employees-cache') || '[]');
    } catch {}
    return snapshot.filter(e => idSet.has(e.id));
  }

  constructor(
    private ref: MatDialogRef<InviteEmployeesSimpleDialogComponent, InviteEmployeesResult>,
    @Inject(MAT_DIALOG_DATA) public dataIn: { assessmentKey: string },
    private data: DataService
  ) {}

  trackById(_: number, e: { id: string }) { return e.id; }

  initials(name: string) {
    if (!name) return '?';
    const [a = '', b = ''] = name.split(' ');
    return (a[0] || '') + (b[0] || '');
  }

  isSelected(id: string) {
    return this.selectedIds.value.includes(id);
  }

  select(id: string) {
    if (!id || this.isSelected(id)) return;
    this.selectedIds.setValue([...this.selectedIds.value, id]);
    this.query.setValue('');
  }

  remove(id: string) {
    this.selectedIds.setValue(this.selectedIds.value.filter(x => x !== id));
  }

  pickFirstIfExact() {
    const q = (this.query.value || '').trim().toLowerCase();
    if (!q) return;
    // best-effort: if the top suggestion is a tight match, add it on Enter
    const sub = this.suggested$.subscribe(list => {
      const top = list[0];
      if (!top) return;
      const n = `${top.name} ${top.department}`.toLowerCase();
      if (n.includes(q)) this.select(top.id);
    });
    sub.unsubscribe();
  }

  close() { this.ref.close(); }
  confirm() { this.ref.close({ selectedIds: this.selectedIds.value }); }
}
