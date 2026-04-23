namespace Najm.GeoLocator.Shared.Contracts.Dtos;

public class DashboardMetricsDto
{
    public int TotalSurveyors { get; set; }
    public int ActiveSurveyors { get; set; }
    public int OfflineSurveyors { get; set; }
    public int OnBreakSurveyors { get; set; }
    public int AssignedSurveyors { get; set; } 
    public int TotalCases { get; set; }
    public int AverageResponseTimeSeconds { get; set; }
    public DateTime LastUpdatedUtc { get; set; }

    //0 Offline
//10 Active
//On Break
//4 Assigned
}
