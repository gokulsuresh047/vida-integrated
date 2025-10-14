import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateSuggestionDialogComponent } from './create-suggestion-dialog.component';

describe('CreateSuggestionDialogComponent', () => {
  let component: CreateSuggestionDialogComponent;
  let fixture: ComponentFixture<CreateSuggestionDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CreateSuggestionDialogComponent]
    });
    fixture = TestBed.createComponent(CreateSuggestionDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
