import { TableColumn } from '../../ui-system/shared-table.component';

export const CASES_COLUMNS = (
  openCase: (row: any) => void,
  statusTpl: any,
  typepl: any,
  clickableCaseNumber = true,
  actionsTpl?: any
): TableColumn[] => [
    {
      key: 'caseNumber',
      label: 'Case Number',
      clickable: clickableCaseNumber,
      onClick: clickableCaseNumber ? openCase : undefined,
      sortable: true,
      sortType: 'string'
    },
    {
      key: 'status',
      label: 'Case Status',
      type: 'custom',
      template: statusTpl,
      sortable: true,
      sortType: 'number'
    },
    {
      key: 'caseType',
      label: 'Case Type',
      type: 'custom',
      template: typepl,
      sortable: true,
      sortType: 'number'
    },
    {
      key: 'assignedSurveyorId',
      label: 'Surveyor',
      sortable: true,
      sortType: 'string'
    },
    {
      key: 'registrationTimeUtc',
      label: 'Registered at',
      type: 'date',
      sortable: true,
      sortType: 'date'
    },
    // {
    //   key: 'assignmentTimeUtc',
    //   label: 'Assigned at',
    //   type: 'date',
    //   sortable: true,
    //   sortType: 'date'
    // },
    ...(actionsTpl ? [{
      key: 'actions',
      label: 'Actions',
      type: 'custom' as const,
      template: actionsTpl
    }] : [])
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

 