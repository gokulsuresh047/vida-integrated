import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InviteEmployeesSimpleDialogComponent, InviteEmployeesResult } from 'src/app/shared/components/invite-employees-simple-dialog/invite-employees-simple-dialog.component';
import { AssessmentCard, ASSESSMENT_CARDS } from 'src/app/shared/models/assesments.data';

@Component({
  selector: 'app-assessments-page',
  templateUrl: './assessments-page.component.html',
  styleUrls: ['./assessments-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentsPageComponent {
  cards: readonly AssessmentCard[] = ASSESSMENT_CARDS;

  constructor(private snack: MatSnackBar, private dialog: MatDialog) {}

  take(key: string) {
    this.snack.open(`(Placeholder) Start “${this.pretty(key)}”`, 'Close', { duration: 2000 });
  }

 invite(key: string) {
  const ref = this.dialog.open<
    InviteEmployeesSimpleDialogComponent,
    { assessmentKey: string },
    InviteEmployeesResult
  >(InviteEmployeesSimpleDialogComponent, {
    width: '520px',
    data: { assessmentKey: key },
  });

  ref.afterClosed().subscribe(result => {
    if (!result || result.selectedIds.length === 0) return;
    // Hook up to your API here
    this.snack.open(`Invited ${result.selectedIds.length} employee(s) to “${this.pretty(key)}”`, 'Close', { duration: 2000 });
  });
}

  private pretty(key: string): string {
    return this.cards.find((c) => c.key === key)?.title ?? key;
  }
}
