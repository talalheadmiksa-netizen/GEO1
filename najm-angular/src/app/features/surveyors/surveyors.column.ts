import { TableColumn } from '../../ui-system/shared-table.component';

export const SURVEYORS_COLUMNS = (
  viewInMap: (row: any) => void,
  statusTpl: any, actionsTpl: any, vehicleTpl: any,
  clickableName = true
): TableColumn[] => [
  {
    key: 'name',
    label: 'Name',
    clickable: clickableName,
    onClick: clickableName ? viewInMap : undefined
  },
  {
    key: 'status',
    label: 'Status',
    type: 'custom',
    template: statusTpl
  },
  {
    key: 'cityNameEn',
    label: 'Address',
    type: 'text'
  },
  {
    key: 'assignedCaseCount',
    label: 'Number of cases',
    type: 'text'
  },
  {
    key: 'vehicleType',
    label: 'Vehicle Type',
    type: 'custom',template:vehicleTpl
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
    key: 'surveyorName',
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