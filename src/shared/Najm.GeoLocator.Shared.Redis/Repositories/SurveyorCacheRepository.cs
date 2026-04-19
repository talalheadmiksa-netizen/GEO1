using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis.Repositories;

public class SurveyorCacheRepository(IRedisConnectionFactory connectionFactory)
{
    private readonly IDatabase _db = connectionFactory.GetDatabase();

    public async Task UpsertAsync(SurveyorMapDto surveyor)
    {
        var key = RedisKeyBuilder.Surveyor(surveyor.SurveyorId);
        var entries = new HashEntry[]
        {
            new("SurveyorId", surveyor.SurveyorId),
            new("Name", surveyor.Name),
            new("Status", (int)surveyor.Status),
            new("VehicleType", surveyor.VehicleType),
            new("AssignedCaseCount", surveyor.AssignedCaseCount),
            new("Latitude", surveyor.Latitude),
            new("Longitude", surveyor.Longitude),
            new("CityId", surveyor.CityId),
            new("ZoneId", surveyor.ZoneId),
            new("SubzoneId", surveyor.SubzoneId)
        };

        await _db.HashSetAsync(key, entries);
        await _db.SetAddAsync(RedisKeyBuilder.ActiveSurveyors(), surveyor.SurveyorId);

        foreach (SurveyorStatus status in Enum.GetValues<SurveyorStatus>())
        {
            await _db.SetRemoveAsync(RedisKeyBuilder.SurveyorsByStatus((int)status), surveyor.SurveyorId);
        }

        await _db.SetAddAsync(RedisKeyBuilder.SurveyorsByStatus(surveyor.Status), surveyor.SurveyorId);
        await _db.SetAddAsync(RedisKeyBuilder.SurveyorsByCity(surveyor.CityId), surveyor.SurveyorId);
    }

    public async Task<List<SurveyorMapDto>> GetAllActiveAsync()
    {
        var ids = await _db.SetMembersAsync(RedisKeyBuilder.ActiveSurveyors());
        var list = new List<SurveyorMapDto>();

        foreach (var id in ids)
        {
            try
            {
                var values = await _db.HashGetAllAsync(RedisKeyBuilder.Surveyor(id!));
                if (values.Length == 0) continue;

                list.Add(new SurveyorMapDto
                {
                    SurveyorId = values.FirstOrDefault(x => x.Name == "SurveyorId").Value!,
                    Name = values.FirstOrDefault(x => x.Name == "Name").Value!,
                    Status = (int)values.FirstOrDefault(x => x.Name == "Status").Value,
                    //Status = (int)(Enum.TryParse<SurveyorStatus>(values.FirstOrDefault(x => x.Name == "Status").Value!, out var status) ? status : SurveyorStatus.Active),
                    VehicleType = (int)values.FirstOrDefault(x => x.Name == "VehicleType").Value!,
                    AssignedCaseCount = (int)values.FirstOrDefault(x => x.Name == "AssignedCaseCount").Value,
                    Latitude = (double)values.FirstOrDefault(x => x.Name == "Latitude").Value,
                    Longitude = (double)values.FirstOrDefault(x => x.Name == "Longitude").Value,
                    CityId = (int)values.FirstOrDefault(x => x.Name == "CityId").Value,
                    ZoneId = (int)values.FirstOrDefault(x => x.Name == "ZoneId").Value,
                    SubzoneId = (int)values.FirstOrDefault(x => x.Name == "SubzoneId").Value
                });
            }
            catch(Exception ex)
            {
                Console.WriteLine("Error In SurveyorCacheRepository while retrieving active surveyors: " + ex.Message);
            }


        }

        return list;
    }
}
