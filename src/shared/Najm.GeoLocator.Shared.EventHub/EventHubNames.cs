using Microsoft.Extensions.Options;
using Najm.GeoLocator.Shared.Configuration.Options;

namespace Najm.GeoLocator.Shared.EventHub;

public class EventHubNames(IOptions<EventHubOptions> options)
{
    private readonly EventHubOptions _options = options.Value;

    public string SurveyorLocation => _options.SurveyorLocationHubName;
    public string SurveyorEvent => _options.SurveyorEventHubName;
    public string CaseEvent => _options.CaseEventHubName;
    public string DashboardMetrics => _options.DashboardMetricsHubName;
    public string AuditTrail => _options.AuditTrailHubName;
}
