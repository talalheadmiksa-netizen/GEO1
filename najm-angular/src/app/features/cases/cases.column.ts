import { TableColumn } from '../../shared/shared-table/shared-table.component';

export const CASES_COLUMNS = (
  openCase: (row: any) => void,
  statusTpl: any
): TableColumn[] => [
  {
    key: 'caseNumber',
    label: 'Case',
    clickable: true,
    onClick: openCase
  },
  {
    key: 'status',
    label: 'Status',
    type: 'custom',
    template: statusTpl
  },
  {
    key: 'caseType',
    label: 'Type'
  },
  {
    key: 'assignedSurveyorId',
    label: 'Surveyor'
  },
  {
    key: 'createdTimeUtc',
    label: 'Registered',
    type: 'date'
  }
];