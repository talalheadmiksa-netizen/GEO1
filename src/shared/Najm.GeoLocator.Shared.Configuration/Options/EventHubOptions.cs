namespace Najm.GeoLocator.Shared.Configuration.Options;

public class EventHubOptions
{
    public string ConnectionString { get; set; } = string.Empty;
    public string SurveyorLocationHubName { get; set; } = "eh-surveyor-location";
    public string SurveyorEventHubName { get; set; } = "eh-surveyor-event";
    public string CaseEventHubName { get; set; } = "eh-case-event";
    public string DashboardMetricsHubName { get; set; } = "eh-dashboard-metrics";
    public string AuditTrailHubName { get; set; } = "eh-audit-trail";
}
