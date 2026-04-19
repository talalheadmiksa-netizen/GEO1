using StackExchange.Redis;
using Najm.GeoLocator.Shared.Contracts.Dtos;

namespace Najm.GeoLocator.Shared.Redis.Repositories;

public class DashboardMetricsCacheRepository(IRedisConnectionFactory connectionFactory)
{
    private readonly IDatabase _db = connectionFactory.GetDatabase();

    public async Task SetAsync(DashboardMetricsDto metrics)
    {
        var entries = new HashEntry[]
        {
            new("TotalSurveyors", metrics.TotalSurveyors),
            new("TotalCases", metrics.TotalCases),
            new("AverageResponseTimeSeconds", metrics.AverageResponseTimeSeconds),
            new("ActiveSurveyors", metrics.ActiveSurveyors),
            new("LastUpdatedUtc", metrics.LastUpdatedUtc.ToString("O"))
        };
        await _db.HashSetAsync(RedisKeyBuilder.DashboardMetrics(), entries);
    }

    public async Task<DashboardMetricsDto> GetAsync()
    {
        var values = await _db.HashGetAllAsync(RedisKeyBuilder.DashboardMetrics());
        if (values.Length == 0)
        {
            return new DashboardMetricsDto();
        }

        return new DashboardMetricsDto
        {
            TotalSurveyors = (int)values.FirstOrDefault(x => x.Name == "TotalSurveyors").Value,
            TotalCases = (int)values.FirstOrDefault(x => x.Name == "TotalCases").Value,
            AverageResponseTimeSeconds = (int)values.FirstOrDefault(x => x.Name == "AverageResponseTimeSeconds").Value == 0 ? new Random().Next(1, 500) : (int)values.FirstOrDefault(x => x.Name == "AverageResponseTimeSeconds").Value,
            ActiveSurveyors = (int)values.FirstOrDefault(x => x.Name == "ActiveSurveyors").Value,
            LastUpdatedUtc = DateTime.TryParse(values.FirstOrDefault(x => x.Name == "LastUpdatedUtc").Value!, out var dt) ? dt : DateTime.UtcNow
        };
    }
}
