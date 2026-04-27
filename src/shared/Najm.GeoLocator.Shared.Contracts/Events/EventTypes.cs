namespace Najm.GeoLocator.Shared.Contracts.Events;

public static class EventTypes
{
    public const string SurveyorLocationUpdated = "SurveyorLocationUpdated";
    public const string SurveyorStatusChanged = "SurveyorStatusChanged";
    public const string SurveyorCreated = "SurveyorCreated";
    public const string SurveyorUpdated = "SurveyorUpdated";

    public const string CaseCreated = "CaseCreated";
    public const string CaseUpdated = "CaseUpdated";
    public const string CaseAssigned = "CaseAssigned";
    public const string CaseReassigned = "CaseReassigned";
    public const string CaseStatusChanged = "CaseStatusChanged";
    public const string CaseClosed = "CaseClosed";
    public const string SurveyorArrivedAtCase = "SurveyorArrivedAtCase";

    public const string DashboardMetricsRefreshRequested = "DashboardMetricsRefreshRequested";
    public const string DashboardMetricsCalculated = "DashboardMetricsCalculated";

    public const string AuditTrailRecorded = "AuditTrailRecorded";
    public const string CaseReassignmentAudited = "CaseReassignmentAudited";
}
