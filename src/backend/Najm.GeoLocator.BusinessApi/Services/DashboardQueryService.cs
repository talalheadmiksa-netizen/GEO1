using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Redis.Repositories;

namespace Najm.GeoLocator.BusinessApi.Services;

public class DashboardQueryService(DashboardMetricsCacheRepository dashboardMetricsCacheRepository)
{
    public Task<DashboardMetricsDto> GetDashboardMetricsAsync(CancellationToken cancellationToken)
        => dashboardMetricsCacheRepository.GetAsync();
}
