import { Component, Input } from '@angular/core';
import { SuggestionStatus } from '../../models';

@Component({
  selector: 'app-status-chip',
  templateUrl: './status-chip.component.html',
  styleUrls: ['./status-chip.component.scss']
})
export class StatusChipComponent {
  @Input() status!: SuggestionStatus;
  get label() { return this.status.replace('_',' ').replace(/\b\w/g, m => m.toUpperCase()); }
}
