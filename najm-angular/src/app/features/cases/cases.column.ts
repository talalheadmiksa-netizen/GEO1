import { TableColumn } from '../../ui-system/shared-table.component';

export const CASES_COLUMNS = (
  openCase: (row: any) => void,
  statusTpl: any,
  typepl: any,
  clickableCaseNumber = true
): TableColumn[] => [
    {
      key: 'caseNumber',
      label: 'Case Number',
      clickable: clickableCaseNumber,
      onClick: clickableCaseNumber ? openCase : undefined
    },
    {
      key: 'status',
      label: 'Case Status',
      type: 'custom',
      template: statusTpl
    },
    {
      key: 'caseType',
      label: 'Case Type',
      type: 'custom',
      template: typepl
    },
    {
      key: 'assignedSurveyorId',
      label: 'Surveyor'
    },
    {
      key: 'registrationTimeUtc',
      label: 'Registered at',
      type: 'date'
    },
    {
      key: 'assignmentTimeUtc',
      label: 'Assigned at',
      type: 'date'
    }
  ];

  export const CASES_SURVEYOR_COLUMNS = (
  statusTpl: any,
 
): TableColumn[] => [
    {
      key: 'caseNumber',
      label: 'Case'
    },
    {
      key: 'status',
      label: 'Status',
      type: 'custom',
      template: statusTpl
    },
    {
      key: 'createdTimeUtc',
      label: 'Created at',
      type: 'date'
    },
   
     {key: "latitude", label: "latitude" },
      { key: "longitude", label: "longitude" },
      { key: "etaMinutes", label: "Est Time" }
  ];

 