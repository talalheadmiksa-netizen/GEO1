using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis.Repositories;

public class CaseCacheRepository(IRedisConnectionFactory connectionFactory)
{
    private readonly IDatabase _db = connectionFactory.GetDatabase();

    public async Task UpsertAsync(CaseMapDto @case)
    {
        var key = RedisKeyBuilder.Case(@case.Id);
        var entries = new HashEntry[]
        {
            new("CaseId", @case.Id),
            new("CaseNumber", @case.CaseNumber),
            new("CaseType", @case.CaseType),
            new("Status", @case.Status),
            new("AssignedSurveyorId", @case.AssignedSurveyorId ?? string.Empty),
            new("Latitude", @case.Latitude),
            new("Longitude", @case.Longitude),
            new("CityId", @case.CityId),
            new("ZoneId", @case.ZoneId),
            new("SubzoneId", @case.SubzoneId)
        };

        await _db.HashSetAsync(key, entries);

        await _db.SetAddAsync(RedisKeyBuilder.ActiveCases(), @case.Id);
        foreach (CaseStatus status in Enum.GetValues<CaseStatus>())
        {
            await _db.SetRemoveAsync(RedisKeyBuilder.CasesByStatus((int)status), @case.Id);
        }

        await _db.SetAddAsync(RedisKeyBuilder.CasesByStatus(@case.Status), @case.Id);
        await _db.SetAddAsync(RedisKeyBuilder.CasesByCity(@case.CityId), @case.Id);

        if (!string.IsNullOrWhiteSpace(@case.AssignedSurveyorId))
        {
            await _db.SetAddAsync(RedisKeyBuilder.SurveyorCases(@case.AssignedSurveyorId), @case.Id);
        }
    }

    public async Task<List<CaseMapDto>> GetAllActiveAsync()
    {
        var ids = await _db.SetMembersAsync(RedisKeyBuilder.ActiveCases());
        var list = new List<CaseMapDto>();

        foreach (var id in ids)
        {
            try
            {
                var values = await _db.HashGetAllAsync(RedisKeyBuilder.Case(id!));
                if (values.Length == 0) continue;

                list.Add(new CaseMapDto
                {
                    Id = values.FirstOrDefault(x => x.Name == "CaseId").Value!,
                    CaseNumber = values.FirstOrDefault(x => x.Name == "CaseNumber").Value!,
                    CaseType = (int)values.FirstOrDefault(x => x.Name == "CaseType").Value!,
                    Status = (int)values.FirstOrDefault(x => x.Name == "Status").Value,
                    //Status = (int)(Enum.TryParse<CaseStatus>(values.FirstOrDefault(x => x.Name == "Status").Value!, out var status) ? status : CaseStatus.Registered),
                    AssignedSurveyorId = values.FirstOrDefault(x => x.Name == "AssignedSurveyorId").Value!,
                    Latitude = (double)values.FirstOrDefault(x => x.Name == "Latitude").Value,
                    Longitude = (double)values.FirstOrDefault(x => x.Name == "Longitude").Value,
                    CityId = (int)values.FirstOrDefault(x => x.Name == "CityId").Value,
                    ZoneId = (int)values.FirstOrDefault(x => x.Name == "ZoneId").Value,
                    SubzoneId = (int)values.FirstOrDefault(x => x.Name == "SubzoneId").Value
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex.Message, "Error during dashboard metrics aggregation.");
            }
        }
        return list;
    }

    public async Task ClearAllAsync()
    {
        var endpoints = _db.Multiplexer.GetEndPoints();

        foreach (var endpoint in endpoints)
        {
            var server = _db.Multiplexer.GetServer(endpoint);

            var keys = server.Keys();

            foreach (var key in keys)
            {
                await _db.KeyDeleteAsync(key);
            }
        }
    }
}
