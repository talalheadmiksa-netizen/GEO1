import { CaseStatusEnum } from "../models/domain.models";

type CaseIconKey =
    | 'registered'
    | 'assigned'
    | 'arrived'
    | 'closed'
    | 'rejected'
    | 'duplicate';

export type CaseMapIconKey =
    | 'normal_registered' | 'normal_assigned' | 'normal_arrived'
    | 'normal_closed'     | 'normal_rejected'  | 'normal_duplicate'
    | 'rms_registered'   | 'rms_assigned'     | 'rms_arrived'
    | 'rms_closed'       | 'rms_rejected'     | 'rms_duplicate';

export const CASE_ICON_PATH: Record<CaseMapIconKey, string> = {
    normal_registered: 'assets/images/map-icons/case/normal/Registered.svg',
    normal_assigned:   'assets/images/map-icons/case/normal/assigned.svg',
    normal_arrived:    'assets/images/map-icons/case/normal/arraived.svg',
    normal_closed:     'assets/images/map-icons/case/normal/closed.svg',
    normal_rejected:   'assets/images/map-icons/case/normal/rejected.svg',
    normal_duplicate:  'assets/images/map-icons/case/normal/duplicated.svg',

    rms_registered:    'assets/images/map-icons/case/rms/registered.svg',
    rms_assigned:      'assets/images/map-icons/case/rms/assigned.svg',
    rms_arrived:       'assets/images/map-icons/case/rms/arraived.svg',
    rms_closed:        'assets/images/map-icons/case/rms/closed.svg',
    rms_rejected:      'assets/images/map-icons/case/rms/rejected.svg',
    rms_duplicate:     'assets/images/map-icons/case/rms/duplicated.svg',
};

const STATUS_KEY_MAP: Record<number, string> = {
    1: 'registered',
    2: 'assigned',
    3: 'arrived',
    4: 'closed',
    5: 'rejected',
    6: 'duplicate',
};

export function getCaseIconPath(caseType: number, status: number): string {
    const typeKey = caseType === 2 ? 'rms' : 'normal';
    const statusKey = STATUS_KEY_MAP[status] ?? 'registered';
    const key = `${typeKey}_${statusKey}` as CaseMapIconKey;
    return CASE_ICON_PATH[key] ?? CASE_ICON_PATH['normal_registered'];
}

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
