using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

namespace Najm.GeoLocator.Shared.Service.Implementation;

public class DashboardQueryService(IDashboardMetricsCacheRepository dashboardMetricsCacheRepository)
{
    public Task<DashboardMetricsDto> GetDashboardMetricsAsync(CancellationToken cancellationToken)
        => dashboardMetricsCacheRepository.GetAsync();
}
