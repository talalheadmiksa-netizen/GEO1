using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

namespace Najm.GeoLocator.BusinessApi.Services;

public class DashboardQueryService(IDashboardMetricsCacheRepository dashboardMetricsCacheRepository)
{
    public Task<DashboardMetricsDto> GetDashboardMetricsAsync(CancellationToken cancellationToken)
        => dashboardMetricsCacheRepository.GetAsync();
}
