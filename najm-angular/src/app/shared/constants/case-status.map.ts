import { Expression } from "@angular/compiler";
import { CaseStatusEnum } from "../../models/domain.models";

type CaseIconKey =
  | 'registered'
  | 'assigned'
  | 'arrived'
  | 'closed'
  | 'rejected'
  | 'duplicate';

export const CASE_STATUS_MAP = {
  [CaseStatusEnum.Registered]: 'registered',
  [CaseStatusEnum.Assigned]: 'assigned',
  [CaseStatusEnum.Arrived]: 'arrived',
  [CaseStatusEnum.Closed]: 'closed',
  [CaseStatusEnum.Rejected]: 'rejected',
  [CaseStatusEnum.Duplicate]: 'duplicate'
} as const satisfies Record<CaseStatusEnum, string>;


export const CASE_STATUS_TO_ICON: Record<number, CaseIconKey> = {
  1: 'registered',
  2: 'assigned',
  3: 'arrived',
  4: 'closed',
  5: 'rejected',
  6: 'duplicate'
};



export const CASE_ICON_SVG: Record<CaseIconKey, string> = {
  registered: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <rect x="8" y="8" width="16" height="16" fill="#3b82f6"/>
    </svg>
  `,

  assigned: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <rect x="8" y="8" width="16" height="16" fill="#f59e0b"/>
    </svg>
  `,

  arrived: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <rect x="8" y="8" width="16" height="16" fill="#22c55e"/>
    </svg>
  `,

  closed: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <rect x="8" y="8" width="16" height="16" fill="#6b7280"/>
    </svg>
  `,

  rejected: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <rect x="8" y="8" width="16" height="16" fill="#ef4444"/>
    </svg>
  `,

  duplicate: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <rect x="8" y="8" width="16" height="16" fill="#a855f7"/>
    </svg>
  `
};


export const CASE_STATUS_CLASS_MAP: Record<CaseStatusEnum, string> = {
  [CaseStatusEnum.Registered]: 'bg-blue-50 text-blue-700 border-blue-200',
  [CaseStatusEnum.Assigned]: 'bg-amber-50 text-amber-700 border-amber-200',
  [CaseStatusEnum.Arrived]: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  [CaseStatusEnum.Closed]: 'bg-gray-50 text-gray-600 border-gray-200',
  [CaseStatusEnum.Rejected]: 'bg-red-50 text-red-700 border-red-200',
  [CaseStatusEnum.Duplicate]: 'bg-purple-50 text-purple-700 border-purple-200',
};


export function getCaseStatusClass(status: CaseStatusEnum): string {
  return CASE_STATUS_CLASS_MAP[status] ?? 'bg-gray-50 text-gray-600';
}

export const AssignStatus = {
Assign: 1, ReAssign:2
}