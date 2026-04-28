import { TableColumn } from '../../../ui-system/shared-table.component';

export const SURVEYORS_COLUMNS = (
  viewInMap: (row: any) => void,
  statusTpl: any, actionsTpl: any, vehicleTpl: any,
  clickableName = true
): TableColumn[] => [
  {
    key: 'name',
    label: 'surveyors.name',
    clickable: clickableName,
    onClick: clickableName ? viewInMap : undefined,
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'status',
    label: 'surveyors.status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'assignedCaseCount',
    label: 'surveyors.assignedCases',
    type: 'text',
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'vehicleType',
    label: 'surveyors.vehicleType',
    type: 'custom',
    template: vehicleTpl,
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'actions',
    label: 'common.actions',
    type: 'custom',
    template: actionsTpl
  }
];


export const AVAILABLE_SURVEYORS_COLUMNS = (
  statusTpl: any,
  actionsTpl: any
): TableColumn[] => [
  { key: 'surveyorId', label: 'surveyors.name' },
  { key: 'status', label: 'surveyors.status', type: 'custom', template: statusTpl },
  { key: 'activeCasesCount', label: 'surveyors.assignedCases' },
  { key: 'distanceToCaseKm', label: 'surveyors.distanceKm' },
  { key: 'actions', label: 'common.actions', type: 'custom', template: actionsTpl },
];
