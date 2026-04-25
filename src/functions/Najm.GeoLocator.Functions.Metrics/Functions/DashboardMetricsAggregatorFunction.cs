using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Constants;
using Najm.GeoLocator.Shared.Domain.Services;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using Najm.GeoLocator.Shared.SignalR;

namespace Najm.GeoLocator.Functions.Metrics.Functions;

/// <summary>
/// Scheduled dashboard aggregation. This function is the only notification function that reads cached/aggregated state,
/// because dashboard cards are batch-oriented and do not need per-event ultra-low-latency pushes.
/// </summary>
public class DashboardMetricsAggregatorFunction(
    //GeoLocatorDbContext dbContext, 
    ICaseCacheRepository caseCacheRepository,
    IDashboardMetricsCacheRepository dashboardMetricsCacheRepository,
    DashboardMetricsCalculator calculator,
    ISignalRNotifier notifier,
    ILogger<DashboardMetricsAggregatorFunction> logger)
{
    [Function(nameof(DashboardMetricsAggregatorFunction))] //"*/30 * * * * *" => s   "0 */30 * * * *" => m
    public async Task Run([TimerTrigger("%Schedules:Dashboard%")] TimerInfo timerInfo, CancellationToken cancellationToken)
    {
        // The schedule expression '*/* 30 * * * *' was not recognized as a valid cron expression or timespan string
        try
        {
            var cases = await caseCacheRepository.GetCasesAsync(new CaseFilterRequest { });//all Cases returned [need filter/pagination]

            await dashboardMetricsCacheRepository.SetAsync(new DashboardMetricsDto
            {
                AverageResponseTimeSeconds = calculator.CalculateAverageResponseTime(cases)
            });
            var metrics = await dashboardMetricsCacheRepository.GetAsync();
            await notifier.BroadcastToDashboardAsync(metrics, SignalRMessageType.DashboardMetrics, cancellationToken);
            logger.LogInformation("Dashboard metrics aggregated and sent to clients.");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error during dashboard metrics aggregation.");
        }

    }
}
