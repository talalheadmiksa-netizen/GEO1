import { SurveyorStatusEnum } from "../../models/domain.models";

type SurveyorIconKey = 'active' | 'inactive' | 'break';

export const SURVEYOR_STATUS_MAP = {
  [SurveyorStatusEnum.Active]: 'Active',
  [SurveyorStatusEnum.Inactive]: 'Inactive',
  [SurveyorStatusEnum.OnBreak]: 'OnBreak',

} as const satisfies Record<SurveyorStatusEnum, string>;

// export const SURVEYOR_STATUS_TO_ICON: Record<SurveyorStatusEnum, SurveyorIconKey> = {
//   [SurveyorStatusEnum.Active]: 'active',
//   [SurveyorStatusEnum.Inactive]: 'inactive',
//   [SurveyorStatusEnum.OnBreak]: 'break'
// };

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