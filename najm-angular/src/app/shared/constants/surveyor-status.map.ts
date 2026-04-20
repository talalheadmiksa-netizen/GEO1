import { SurveyorStatusEnum, SurveyorTypeEnum } from "../../models/domain.models";

type SurveyorIconKey = 'active' | 'inactive' | 'break';

export const SURVEYOR_STATUS_MAP = {
  [SurveyorStatusEnum.Active]: 'Active',
  [SurveyorStatusEnum.Inactive]: 'Inactive',
  [SurveyorStatusEnum.OnBreak]: 'OnBreak',

} as const satisfies Record<SurveyorStatusEnum, string>;


export const SURVEYOR_STATUS_TO_ICON: Record<number, SurveyorIconKey> = {
  1: 'active',
  2: 'inactive',
  3: 'break'
};


export const SURVEYOR_ICON_PATH: Record<SurveyorIconKey, string> = {
  active: 'assets/map-icons/surveyors/active.svg',
  inactive: 'assets/svgs/surveyor/inactive.png',
  break: 'assets/svgs/surveyor/break.png',
};

export function getSurveyorTypeClass(type: number): string {
  switch (type) {
    case 1:
      return 'bg-blue-50 text-blue-700';      // Car
    case 2:
      return 'bg-green-50 text-green-700';    // Motorcycle
    default:
      return 'bg-gray-50 text-gray-500';
  }
}

export const SURVEYOR_TYPE_LABEL_MAP: Record<SurveyorTypeEnum, string> = {
  [SurveyorTypeEnum.Car]: 'Car',
  [SurveyorTypeEnum.Motorcycle]: 'Motorcycle'
};

export const SURVEYOR_STATUS: {
  [key: number]: { text: string; classes: string };
} = {
  1: { text: 'Active', classes: 'bg-green-100 text-green-700' },
  2: { text: 'Offline', classes: 'bg-blue-100 text-blue-700' },
  3: { text: 'OnBreak', classes: 'bg-yellow-100 text-yellow-700' }
};

export function getSurveyorStatusText(status: number): string {
  return SURVEYOR_STATUS[status]?.text || 'Unknown Status';
}

export function getSurveyorStatusClasses(status: number): string {
  return SURVEYOR_STATUS[status]?.classes || 'bg-gray-50 text-gray-500';
}