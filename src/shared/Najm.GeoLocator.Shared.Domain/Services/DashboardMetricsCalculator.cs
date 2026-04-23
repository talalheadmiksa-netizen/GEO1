using Najm.GeoLocator.Shared.Contracts.Dtos;
//using Najm.GeoLocator.Shared.Data;

namespace Najm.GeoLocator.Shared.Domain.Services;

/// <summary>
/// Centralized metrics calculation. Keeping this in one place avoids logic drift across APIs/functions.
/// </summary>
public class DashboardMetricsCalculator
{
    public int CalculateAverageResponseTime(List<CaseMapDto> cases)
    {
        var durations = cases?.Where(x => x.RegistrationTimeUtc != null && x.ArrivalTimeUtc != null)
                  .Select(x => (x.ArrivalTimeUtc.Value - x.RegistrationTimeUtc).TotalSeconds)
                  .DefaultIfEmpty(0)
                  .Average() ?? 0; 
        return (int)durations;
    }
}
