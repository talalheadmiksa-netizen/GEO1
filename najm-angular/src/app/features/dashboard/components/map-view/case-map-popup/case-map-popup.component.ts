import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseItem, CaseStatusEnum, TranslatePipe } from '../../../../../shared';
import { AssignStatus } from '../../../../../shared';

@Component({
  selector: 'app-case-map-popup',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './case-map-popup.component.html',
})
export class CaseMapPopupComponent {
  @Input({ required: true }) selectedCase!: CaseItem;
  @Input({ required: true }) caseFields!: { label: string; value: string | number }[];
  @Input() isAdmin = false;
  /** Key of the field whose value should be rendered as a clickable surveyor link */
  @Input() surveyorFieldLabel = '';

  @Output() assign = new EventEmitter<{ selectedCase: CaseItem; assignType: number }>();
  @Output() surveyorClick = new EventEmitter<void>();

  readonly CaseStatusEnum = CaseStatusEnum;
  readonly AssignStatus = AssignStatus;

  headerColor(): string {
    const colors: Record<number, Record<number, string>> = {
      1: { 1: '#edb623', 2: '#1f88e9', 3: '#6a4ade', 4: '#33835c', 5: '#ef4444', 6: '#333333' },
      2: { 1: '#d946ef', 2: '#3b82f6', 3: '#8b5cf6', 4: '#10b981', 5: '#6b7280' },
    };
    return colors[this.selectedCase.caseType]?.[this.selectedCase.status] ?? '#333333';
  }

  onAssign(assignType: number): void {
    this.assign.emit({ selectedCase: this.selectedCase, assignType });
  }
}
