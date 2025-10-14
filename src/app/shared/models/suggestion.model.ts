export type SuggestionStatus = | 'pending' | 'in_progress' | 'completed' | 'dismissed' | 'overdue';
export type SuggestionType = | 'exercise' | 'equipment' | 'behavioural' | 'lifestyle';
export type SuggestionPriority = 'low' | 'medium' | 'high';
export type SuggestionSource = 'vida' | 'admin';

export interface Suggestion {
  id: string;
  employeeId: string;
  type: SuggestionType;
  description: string;
  status: SuggestionStatus;
  priority: SuggestionPriority;
  source: SuggestionSource;
  createdBy?: string;
  // ISO-8601 strings from your sample data
  dateCreated: string;
  dateUpdated: string;
  dateCompleted?: string;
  notes?: string;
}
