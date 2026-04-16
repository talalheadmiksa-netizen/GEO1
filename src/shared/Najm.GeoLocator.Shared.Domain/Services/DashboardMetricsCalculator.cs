using Najm.GeoLocator.Shared.Contracts.Dtos;
//using Najm.GeoLocator.Shared.Data;

namespace Najm.GeoLocator.Shared.Domain.Services;

/// <summary>
/// Centralized metrics calculation. Keeping this in one place avoids logic drift across APIs/functions.
/// </summary>
public class DashboardMetricsCalculator
{
    public DashboardMetricsDto CalculateFromState(
        IEnumerable<dynamic> surveyors,
        IEnumerable<dynamic> cases)
    {
        var surveyorList = surveyors.ToList();
        var caseList = cases.ToList();
        var activeSurveyors = surveyorList.Count(x => (string?)x.Status == "Active" || (int?)x.Status == 1);
        var totalCases = caseList.Count;
        var totalSurveyors = surveyorList.Count;
        var averageResponse = caseList
            .Where(x => x.AssignmentTimeUtc is DateTime && x.CreatedTimeUtc is DateTime)
            .Select(x => (int)(((DateTime)x.AssignmentTimeUtc - (DateTime)x.CreatedTimeUtc).TotalSeconds))
            .DefaultIfEmpty(0)
            .Average();

        return new DashboardMetricsDto
        {
            TotalSurveyors = totalSurveyors,
            TotalCases = totalCases,
            ActiveSurveyors = activeSurveyors,
            AverageResponseTimeSeconds = (int)averageResponse,
            LastUpdatedUtc = DateTime.UtcNow
        };
    }
}
