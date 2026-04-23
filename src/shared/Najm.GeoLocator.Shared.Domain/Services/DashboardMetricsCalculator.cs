using Najm.GeoLocator.Shared.Contracts.Dtos;
//using Najm.GeoLocator.Shared.Data;

namespace Najm.GeoLocator.Shared.Domain.Services;

/// <summary>
/// Centralized metrics calculation. Keeping this in one place avoids logic drift across APIs/functions.
/// </summary>
public class DashboardMetricsCalculator
{
    public DashboardMetricsDto CalculateAverageResponseTime(List<CaseMapDto> cases)
    {
        var durations = cases?.Where(x => x.ArrivalTimeUtc != null).Select(x => 
                        (x.ArrivalTimeUtc!.Value - x.RegistrationTimeUtc).TotalSeconds)?.Average() ?? 0;
          
        return new DashboardMetricsDto
        {                            
            AverageResponseTimeSeconds = (int)durations, 
            LastUpdatedUtc = DateTime.UtcNow
        };
    }
}
