import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ViewPageComponent } from './pages/view-page/view-page.component';
import { SuggestionsKpisComponent } from './components/suggestions-kpis/suggestions-kpis.component';
import { SuggestionsTrendComponent } from './components/suggestions-trend/suggestions-trend.component';
import { SuggestionsTableComponent } from './components/suggestions-table/suggestions-table.component';
import { SuggestionDetailsDrawerComponent } from './components/suggestion-details-drawer/suggestion-details-drawer.component';
import { AdvancedFiltersComponent } from './components/advanced-filters/advanced-filters.component';
import { CreateSuggestionDialogComponent } from './components/create-suggestion-dialog/create-suggestion-dialog.component';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatPaginatorModule } from '@angular/material/paginator';



const routes: Routes = [{ path: '', component: ViewPageComponent }];

@NgModule({
  declarations: [
    ViewPageComponent,
    SuggestionsKpisComponent,
    SuggestionsTrendComponent,
    SuggestionsTableComponent,
    SuggestionDetailsDrawerComponent,
    AdvancedFiltersComponent,
    CreateSuggestionDialogComponent,

  ],
  imports: [
    SharedModule,
    FormsModule,
    MatPaginatorModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonToggleModule,
    MatChipsModule,
    MatExpansionModule,
    MatTooltipModule,
    MatButtonModule,
    MatSidenavModule,
    MatIconModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatCheckboxModule,
    MatSelectModule,
    MatMenuModule,
    RouterModule.forChild(routes)
  ],
})
export class SuggestionsModule { }
