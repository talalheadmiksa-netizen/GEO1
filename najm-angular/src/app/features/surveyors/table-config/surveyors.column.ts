import { TemplateRef } from '@angular/core';
import { Surveyor } from '../../../shared/models/domain.models';
import { TableColumn } from '../../../ui-system';

export const SURVEYORS_COLUMNS = (
  viewInMap: (row: Surveyor) => void,
  statusTpl: TemplateRef<unknown>,
  actionsTpl: TemplateRef<unknown>,
  vehicleTpl: TemplateRef<unknown>,
  clickableName = true,
): TableColumn[] => [
  {
    key: 'name',
    label: 'surveyors.name',
    clickable: clickableName,
    onClick: clickableName ? viewInMap : undefined,
    sortable: true,
    sortType: 'string',
  },
  {
    key: 'status',
    label: 'surveyors.status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'number',
  },
  {
    key: 'assignedCaseCount',
    label: 'surveyors.assignedCases',
    type: 'text',
    sortable: true,
    sortType: 'number',
  },
  {
    key: 'vehicleType',
    label: 'surveyors.vehicleType',
    type: 'custom',
    template: vehicleTpl,
    sortable: true,
    sortType: 'number',
  },
  {
    key: 'actions',
    label: 'common.actions',
    type: 'custom',
    template: actionsTpl,
  },
];

export const AVAILABLE_SURVEYORS_COLUMNS = (
  statusTpl: TemplateRef<unknown>,
  actionsTpl: TemplateRef<unknown>,
): TableColumn[] => [
  { key: 'surveyorName', label: 'surveyors.name' },
  { key: 'status', label: 'surveyors.status', type: 'custom', template: statusTpl },
  { key: 'activeCasesCount', label: 'surveyors.assignedCases' },
  { key: 'distanceToCaseKm', label: 'surveyors.distanceKm' },
  { key: 'actions', label: 'common.actions', type: 'custom', template: actionsTpl },
];
