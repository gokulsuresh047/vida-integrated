import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppShellComponent } from './layout/app-shell/app-shell.component';

const routes: Routes = [
  {
    path: '',
    component: AppShellComponent,
    children: [
      {
        path: 'dashboard',
        data: { title: 'Dashboard' },
        loadChildren: () => import('./features/dashboard/dashboard.module').then(m => m.DashboardModule)
      },
      {
        path: 'suggestions',
        data: { title: 'Suggestions' },
        loadChildren: () => import('./features/suggestions/suggestions.module').then(m => m.SuggestionsModule)
      },
      {
        path: 'assessments',
        data: { title: 'Assessments' },
        loadChildren: () => import('./features/assessments/assessments.module').then(m => m.AssessmentsModule)
      },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
