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

export const POLICE_CAR_SVG = `
<svg width="32" height="32" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g>
    <rect x="10" y="28" width="44" height="16" rx="4" fill="#1a73e8"/>
    <rect x="18" y="20" width="28" height="10" rx="3" fill="#4285F4"/>
    <circle cx="20" cy="48" r="5" fill="#111827"/>
    <circle cx="44" cy="48" r="5" fill="#111827"/>
    <rect x="14" y="32" width="36" height="4" fill="#ffffff" opacity="0.6"/>
    <circle cx="32" cy="18" r="2" fill="#ef4444"/>
    <circle cx="36" cy="18" r="2" fill="#22c55e"/>
  </g>
</svg>
`;

export const INCIDENT_CASE_SVG = `
<svg width="34" height="34" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <g>
    <!-- outer alert circle -->
    <circle cx="32" cy="32" r="22" fill="#ef4444" opacity="0.15"/>

    <!-- main pin -->
    <circle cx="32" cy="28" r="14" fill="#ef4444"/>

    <!-- inner warning icon -->
    <path d="M32 20 L38 34 H26 Z" fill="white"/>
    <rect x="30.5" y="26" width="3" height="6" fill="white"/>

    <!-- bottom pointer -->
    <path d="M32 58 L24 40 H40 Z" fill="#ef4444"/>
  </g>
</svg>
`;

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