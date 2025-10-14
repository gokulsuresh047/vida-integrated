import { Component, EventEmitter, Input, Output } from '@angular/core';
import { SuggestionPriority, SuggestionStatus, SuggestionType } from '../../../../shared/models/suggestion.model';

@Component({
  selector: 'app-suggestion-details-drawer',
  templateUrl: './suggestion-details-drawer.component.html',
  styleUrls: ['./suggestion-details-drawer.component.scss'],
})
export class SuggestionDetailsDrawerComponent {
  // Selected suggestion to display
  @Input() row: {
    id: string;
    employeeName: string;
    department: string;
    riskLevel?: 'low' | 'medium' | 'high';
    type: SuggestionType;
    source?: 'vida' | 'admin';
    description: string;
    status: SuggestionStatus;
    priority: SuggestionPriority;
    dateCreated?: string;
    dateUpdated?: string;
    dateCompleted?: string;
    notes?: string;
  } | null = null;

  // Drawer events
  @Output() close = new EventEmitter<void>();

  // Mutations propagated to parent
  @Output() updateStatus = new EventEmitter<{ id: string; status: SuggestionStatus }>();
  @Output() updatePriority = new EventEmitter<{ id: string; priority: SuggestionPriority }>();

  // Optional: new comment for this suggestion
  @Output() addComment = new EventEmitter<{ id: string; text: string }>();

  // Build initials from full name
  initials(name?: string) {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    return (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  }

  // Status change handler
  onStatusChange(value: SuggestionStatus) {
    if (!this.row) return;
    this.updateStatus.emit({ id: this.row.id, status: value });
  }

  // Priority change handler
  onPriorityChange(value: SuggestionPriority) {
    if (!this.row) return;
    this.updatePriority.emit({ id: this.row.id, priority: value });
  }

  // Add a comment and clear input
  submitComment(input: HTMLTextAreaElement) {
    const text = input.value?.trim();
    if (!text || !this.row) return;
    this.addComment.emit({ id: this.row.id, text });
    input.value = '';
  }
}
