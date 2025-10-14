import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { Employee } from '../../../../shared/models/employee.model';


export type CreateSuggestionDialogResult = {
  employeeId: string;
  type: 'exercise' | 'equipment' | 'behavioural' | 'lifestyle';
  priority: 'low' | 'medium' | 'high';
  description: string;
  notes?: string;
};

@Component({
  selector: 'app-create-suggestion-dialog',
  templateUrl: './create-suggestion-dialog.component.html',
  styleUrls: ['./create-suggestion-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateSuggestionDialogComponent {
  // Reactive form
  form = this.fb.group({
    employeeId: ['', Validators.required],
    type: ['exercise' as const, Validators.required],
    priority: ['medium' as const, Validators.required],
    description: ['', [Validators.required]],
    notes: [''],
  });

  // Employee options (cached seed)
  employees: Employee[] = JSON.parse(localStorage.getItem('msk-employees-cache') || '[]');

  constructor(
    private fb: FormBuilder,
    private ref: MatDialogRef<CreateSuggestionDialogComponent, CreateSuggestionDialogResult>
  ) { }

  save() {
    if (this.form.invalid) return;
    this.ref.close(this.form.value as CreateSuggestionDialogResult);
  }

  cancel() {
    this.ref.close();
  }
}
