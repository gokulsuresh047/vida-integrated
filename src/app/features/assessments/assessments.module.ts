import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

/* Material */
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDialogModule } from '@angular/material/dialog';
import { MatOptionModule } from '@angular/material/core'; 

/* Page & Dialog */
import { AssessmentsPageComponent } from './pages/assessments-page/assessments-page.component';
import { InviteEmployeesSimpleDialogComponent } from 'src/app/shared/components/invite-employees-simple-dialog/invite-employees-simple-dialog.component';
import { MatChipsModule } from '@angular/material/chips';
import { MatAutocompleteModule } from '@angular/material/autocomplete';// ✅ add

const routes: Routes = [{ path: '', component: AssessmentsPageComponent }];

@NgModule({
  declarations: [
    AssessmentsPageComponent,
    InviteEmployeesSimpleDialogComponent, 
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,

    
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatIconModule, MatButtonModule,  MatDialogModule,
    MatOptionModule, 
    MatChipsModule,
    MatAutocompleteModule,

    RouterModule.forChild(routes),
  ],
})
export class AssessmentsModule {}
