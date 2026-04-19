import { TableColumn } from '../../ui-system/shared-table.component';

export const SURVEYORS_COLUMNS = (
  viewInMap: (row: any) => void,
  statusTpl: any , actionsTpl:any
): TableColumn[] => [
  {
    key: 'name',
    label: 'Name',
    clickable: true,
    onClick: viewInMap
  },
  {
    key: 'status',
    label: 'Status',
    type: 'custom',
    template: statusTpl
  },
  {
    key: 'address',
    label: 'Address',
    type: 'text'
  },
  {
    key: 'casesNo',
    label: 'Number of cases',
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
    key: 'name',
    label: 'Name',
  
  },
  {
    key: 'status',
    label: 'Status',
    type:'custom',
    template:statusTpl
  
  },
  {
    key: 'casesNo',
    label: 'Number of cases',
  },
  {
    key: 'distance',
    label: 'Distance',
  },
  {
    key: 'actions',
    label: 'Action',
    type: 'custom',
    template: actionsTpl
  },

  
  

 
  
];