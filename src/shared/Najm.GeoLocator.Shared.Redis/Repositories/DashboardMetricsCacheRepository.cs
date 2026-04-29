using StackExchange.Redis;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

namespace Najm.GeoLocator.Shared.Redis.Repositories;

public class DashboardMetricsCacheRepository(IRedisConnectionFactory connectionFactory) : IDashboardMetricsCacheRepository
{
    private readonly IDatabase _db = connectionFactory.GetDatabase();

    public async Task SetAsync(DashboardMetricsDto metrics)
    {
        var entries = new HashEntry[]
        {
            new("AverageResponseTimeSeconds", metrics.AverageResponseTimeSeconds),
            new("LastUpdatedUtc", DateTime.UtcNow.ToString("O"))
            //new("TotalSurveyors", metrics.TotalSurveyors),
            //new("TotalCases", metrics.TotalCases),
            //new("ActiveSurveyors", metrics.ActiveSurveyors),
        };
        await _db.HashSetAsync(RedisKeyBuilder.DashboardMetrics(), entries);
    }


    public async Task<DashboardMetricsDto> GetAsync()
    {
        var batch = _db.CreateBatch();
        var totalSurveyorsTask = batch.SortedSetLengthAsync(RedisKeyBuilder.AllSurveyorsIds());
        var activeSurveyorsTask = batch.SortedSetLengthAsync(RedisKeyBuilder.SurveyorsByStatus((int)SurveyorStatus.Active));
        var offlineSurveyorsTask = batch.SortedSetLengthAsync(RedisKeyBuilder.SurveyorsByStatus((int)SurveyorStatus.Offline));
        var breakSurveyorsTask = batch.SortedSetLengthAsync(RedisKeyBuilder.SurveyorsByStatus((int)SurveyorStatus.OnBreak));
        var assignedSurveyorsTask = batch.SortedSetLengthAsync(RedisKeyBuilder.SurveyorsWithAssignedCases());
        var totalCasesTask = batch.SortedSetLengthAsync(RedisKeyBuilder.AllCasesIds());
        var metricTask = batch.HashGetAllAsync(RedisKeyBuilder.DashboardMetrics());
        batch.Execute();

        var totalSurveyors = await totalSurveyorsTask;
        var activeSurveyors = await activeSurveyorsTask;
        var offlineSurveyors = await offlineSurveyorsTask;
        var breakSurveyors = await breakSurveyorsTask;
        var assignedSurveyors = await assignedSurveyorsTask;
        var totalCases = await totalCasesTask;
        var metricValues = await metricTask;

        var avgResponseTime = metricValues.FirstOrDefault(x => x.Name == "AverageResponseTimeSeconds");
        var lastUpdated = metricValues.FirstOrDefault(x => x.Name == "LastUpdatedUtc");

        return new DashboardMetricsDto
        {
            TotalSurveyors = (int)totalSurveyors,
            ActiveSurveyors = (int)activeSurveyors,
            OfflineSurveyors = (int)offlineSurveyors,
            OnBreakSurveyors = (int)breakSurveyors,
            AssignedSurveyors = (int)assignedSurveyors,
            TotalCases = (int)totalCases,
            AverageResponseTimeSeconds = Math.Abs(avgResponseTime.Value.HasValue ? (int)avgResponseTime.Value : 0),
            LastUpdatedUtc = DateTime.TryParse(lastUpdated.Value, out var dt) ? dt : DateTime.UtcNow
        };
    }

}
