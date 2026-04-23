using Najm.GeoLocator.Shared.Contracts.Dtos;

namespace Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

public interface IDashboardMetricsCacheRepository
{
    Task SetAsync(DashboardMetricsDto metrics);
    Task<DashboardMetricsDto> GetAsync();
}
