import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-suggestions-kpis',
  templateUrl: './suggestions-kpis.component.html',
  styleUrls: ['./suggestions-kpis.component.scss']
})
export class SuggestionsKpisComponent {
  @Input() kpis: { pending: number; completed: number; overdue: number } | null = null;
}
