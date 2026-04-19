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


 export const SURVEYOR_ICON_SVG: Record<SurveyorIconKey, string> = {
  active: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <circle cx="16" cy="16" r="10" fill="#22c55e"/>
    </svg>
  `,
  inactive: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <circle cx="16" cy="16" r="10" fill="#ef4444"/>
    </svg>
  `,
  break: `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <circle cx="16" cy="16" r="10" fill="#facc15"/>
    </svg>
  `
};