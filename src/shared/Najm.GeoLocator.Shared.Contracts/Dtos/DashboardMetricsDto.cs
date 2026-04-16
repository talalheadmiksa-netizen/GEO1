namespace Najm.GeoLocator.Shared.Contracts.Dtos;

public class DashboardMetricsDto
{
    public int TotalSurveyors { get; set; }
    public int TotalCases { get; set; }
    public int AverageResponseTimeSeconds { get; set; }
    public int ActiveSurveyors { get; set; }
    public DateTime LastUpdatedUtc { get; set; }
}
