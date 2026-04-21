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



export const INCIDENT_CASE_SVG: Record<CaseIconKey, string> = {
    registered: 'assets/map-icons/case/rms.svg',
    assigned: `  assets/map-icons/case/assigned.svg`,
    arrived: `
    assets/map-icons/case/arrived.svg
  `,
    rejected: `
   assets/map-icons/case/rejected.svg
  `,
    duplicate: `
   assets/map-icons/case/rejected.svg
  `,
    closed: `
   assets/map-icons/case/rms.svg
  `,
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
    Assign: 1, ReAssign: 2
}