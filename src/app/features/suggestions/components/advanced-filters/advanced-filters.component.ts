import { ChangeDetectionStrategy, Component, EventEmitter, Output } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

type Option = { value: string; label: string };

@Component({
  selector: 'app-advanced-filters',
  templateUrl: './advanced-filters.component.html',
  styleUrls: ['./advanced-filters.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdvancedFiltersComponent {
  // Emits current filter values to parent
  @Output() apply = new EventEmitter<{
    type: string;
    priority: string;
    dateCreated: { from: Date | null; to: Date | null };
    dateUpdated: { from: Date | null; to: Date | null };
  }>();

  // Reactive form state
  form: FormGroup = this.fb.group({
    type: ['all'],
    priority: ['all'],
    dateCreated: this.fb.group({
      from: [null],
      to: [null],
    }),
    dateUpdated: this.fb.group({
      from: [null],
      to: [null],
    }),
  });

  // Select options
  readonly typeOptions: Option[] = [
    { value: 'all', label: 'All' },
    { value: 'exercise', label: 'Exercise' },
    { value: 'equipment', label: 'Equipment' },
    { value: 'behavioural', label: 'Behavioural' },
    { value: 'lifestyle', label: 'Lifestyle' },
  ];

  readonly priorityOptions: Option[] = [
    { value: 'all', label: 'All' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ];

  constructor(private fb: FormBuilder) {}

  // Emit current form value
  onApply() {
    this.apply.emit(this.form.getRawValue());
  }

  // Reset to defaults and emit
  onClear() {
    this.form.reset({
      type: 'all',
      priority: 'all',
      dateCreated: { from: null, to: null },
      dateUpdated: { from: null, to: null },
    });
    this.onApply();
  }
}
