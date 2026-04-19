import { TableColumn } from '../../ui-system/shared-table.component';

export const CASES_COLUMNS = (
  openCase: (row: any) => void,
  statusTpl: any,
  typepl: any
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
      label: 'Type',
      type: 'custom',
      template: typepl
    },
    {
      key: 'assignedSurveyorId',
      label: 'Surveyor'
    },
    {
      key: 'registrationTimeUtc',
      label: 'Registered',
      type: 'date'
    }
  ];