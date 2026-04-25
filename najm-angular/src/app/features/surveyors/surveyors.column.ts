import { TableColumn } from '../../ui-system/shared-table.component';

export const SURVEYORS_COLUMNS = (
  viewInMap: (row: any) => void,
  statusTpl: any, actionsTpl: any, vehicleTpl: any,
  clickableName = true
): TableColumn[] => [
  {
    key: 'name',
    label: 'Surveyor Name',
    clickable: clickableName,
    onClick: clickableName ? viewInMap : undefined,
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'status',
    label: 'Surveyor Status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'assignedCaseCount',
    label: 'Number Of Assigned Cases',
    type: 'text',
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'vehicleType',
    label: 'Vehicle Type',
    type: 'custom',
    template: vehicleTpl,
    sortable: true,
    sortType: 'number'
  },
  {
    key: 'actions',
    label: 'Actions',
    type: 'custom',
    template: actionsTpl
  }
 
  
];


export const AVAILABLE_SURVEYORS_COLUMNS = (
statusTpl:any,
  actionsTpl:any
): TableColumn[] => [
  {
    key: 'surveyorId',
    label: 'Name',
  
  },
  {
    key: 'status',
    label: 'Status',
    type:'custom',
    template:statusTpl
  
  },
  {
    key: 'activeCasesCount',
    label: 'Number of cases',
  },
  {
    key: 'distanceToCaseKm',
    label: 'Distance',
  },
  {
    key: 'actions',
    label: 'Action',
    type: 'custom',
    template: actionsTpl
  },

  
  

 
  
];