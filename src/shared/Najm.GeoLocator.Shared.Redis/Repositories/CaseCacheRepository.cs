using StackExchange.Redis;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Redis.Repositories;

public class CaseCacheRepository(IRedisConnectionFactory connectionFactory)
{
    private readonly IDatabase _db = connectionFactory.GetDatabase();

    public async Task UpsertAsync(CaseMapDto @case)
    {
        var key = RedisKeyBuilder.Case(@case.CaseId);
        var entries = new HashEntry[]
        {
            new("CaseId", @case.CaseId),
            new("CaseNumber", @case.CaseNumber),
            new("CaseType", @case.CaseType),
            new("Status", @case.Status.ToString()),
            new("AssignedSurveyorId", @case.AssignedSurveyorId ?? string.Empty),
            new("Latitude", @case.Latitude),
            new("Longitude", @case.Longitude),
            new("CityId", @case.CityId),
            new("ZoneId", @case.ZoneId),
            new("SubzoneId", @case.SubzoneId)
        };

        await _db.HashSetAsync(key, entries);

        await _db.SetAddAsync(RedisKeyBuilder.ActiveCases(), @case.CaseId);
        foreach (CaseStatus status in Enum.GetValues<CaseStatus>())
        {
            await _db.SetRemoveAsync(RedisKeyBuilder.CasesByStatus(status.ToString()), @case.CaseId);
        }

        await _db.SetAddAsync(RedisKeyBuilder.CasesByStatus(@case.Status.ToString()), @case.CaseId);
        await _db.SetAddAsync(RedisKeyBuilder.CasesByCity(@case.CityId), @case.CaseId);

        if (!string.IsNullOrWhiteSpace(@case.AssignedSurveyorId))
        {
            await _db.SetAddAsync(RedisKeyBuilder.SurveyorCases(@case.AssignedSurveyorId), @case.CaseId);
        }
    }

    public async Task<List<CaseMapDto>> GetAllActiveAsync()
    {
        var ids = await _db.SetMembersAsync(RedisKeyBuilder.ActiveCases());
        var list = new List<CaseMapDto>();

        foreach (var id in ids)
        {
            var values = await _db.HashGetAllAsync(RedisKeyBuilder.Case(id!));
            if (values.Length == 0) continue;

            list.Add(new CaseMapDto
            {
                CaseId = values.FirstOrDefault(x => x.Name == "CaseId").Value!,
                CaseNumber = values.FirstOrDefault(x => x.Name == "CaseNumber").Value!,
                CaseType = values.FirstOrDefault(x => x.Name == "CaseType").Value!,
                Status = Enum.TryParse<CaseStatus>(values.FirstOrDefault(x => x.Name == "Status").Value!, out var status) ? status : CaseStatus.Registered,
                AssignedSurveyorId = values.FirstOrDefault(x => x.Name == "AssignedSurveyorId").Value!,
                Latitude = (double)values.FirstOrDefault(x => x.Name == "Latitude").Value,
                Longitude = (double)values.FirstOrDefault(x => x.Name == "Longitude").Value,
                CityId = (int)values.FirstOrDefault(x => x.Name == "CityId").Value,
                ZoneId = (int)values.FirstOrDefault(x => x.Name == "ZoneId").Value,
                SubzoneId = (int)values.FirstOrDefault(x => x.Name == "SubzoneId").Value
            });
        }

        return list;
    }
}
