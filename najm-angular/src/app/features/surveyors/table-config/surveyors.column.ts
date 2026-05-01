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
    width: '28%',
  },
  {
    key: 'status',
    label: 'surveyors.status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'number',
    width: '18%',
  },
  {
    key: 'assignedCaseCount',
    label: 'surveyors.assignedCases',
    type: 'text',
    sortable: true,
    sortType: 'number',
    width: '14%',
  },
  {
    key: 'vehicleType',
    label: 'surveyors.vehicleType',
    type: 'custom',
    template: vehicleTpl,
    sortable: true,
    sortType: 'number',
    width: '20%',
  },
  {
    key: 'actions',
    label: 'common.actions',
    type: 'custom',
    template: actionsTpl,
    width: '20%',
  },
];

export const AVAILABLE_SURVEYORS_COLUMNS = (
  statusTpl: TemplateRef<unknown>,
  actionsTpl: TemplateRef<unknown>,
): TableColumn[] => [
  { key: 'surveyorName', label: 'surveyors.name', width: '25%' },
  { key: 'status', label: 'surveyors.status', type: 'custom', template: statusTpl, width: '20%' },
  { key: 'activeCasesCount', label: 'surveyors.assignedCases', width: '18%' },
  { key: 'distanceToCaseKm', label: 'surveyors.distanceKm', width: '17%' },
  { key: 'actions', label: 'common.actions', type: 'custom', template: actionsTpl, width: '20%' },
];
