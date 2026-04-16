namespace Najm.GeoLocator.Shared.Contracts.Events.Payloads;

public class DashboardMetricsCalculatedPayload
{
    public int TotalSurveyors { get; set; }
    public int ActiveSurveyors { get; set; }
    public int InactiveSurveyors { get; set; }
    public int OnBreakSurveyors { get; set; }
    public int TotalCases { get; set; }
    public int OpenCases { get; set; }
    public int ClosedCases { get; set; }
    public int AvgResponseTimeSeconds { get; set; }
    public DateTime CalculatedAtUtc { get; set; } = DateTime.UtcNow;
}
