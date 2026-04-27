import { CaseAuditData, SurveyorAuditData } from "./audit-trails.model";

export enum EntityType
{
    SurveyorEntity = 1,
    CaseEntity = 2
}


 export type TimelineDataMap = {
  [EntityType.CaseEntity]: CaseAuditData;
  [EntityType.SurveyorEntity]: SurveyorAuditData;
};