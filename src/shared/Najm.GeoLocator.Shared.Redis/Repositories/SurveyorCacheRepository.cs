using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Redis.Extensions;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis.Repositories;

public class SurveyorCacheRepository(
    IRedisConnectionFactory connectionFactory,
    ILogger<SurveyorCacheRepository> logger) : ISurveyorCacheRepository
{
    private readonly IDatabase _db = connectionFactory.GetDatabase();
 

    //Write  
    public async Task UpsertAsync(SurveyorMapDto surveyorDto)
    {
        try
        {
            var db = _db;
            var score = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var oldSurveyor = await GetSurveyorDetailsAsync(surveyorDto.Id);
            var transaction = db.CreateTransaction();

            // 1. Payload/Data
            _ = transaction.HashSetAsync(RedisKeyBuilder.Surveyor(surveyorDto.Id), surveyorDto.ToRedisHashEntry());

            // 2. Indexes
            _ = transaction.SortedSetAddAsync(RedisKeyBuilder.AllSurveyorsIds(), surveyorDto.Id, score);
            _ = transaction.SortedSetAddAsync(RedisKeyBuilder.SurveyorsByStatus(surveyorDto.Status), surveyorDto.Id, score);
            _ = transaction.SortedSetAddAsync(RedisKeyBuilder.SurveyorsByVehicleType(surveyorDto.VehicleType), surveyorDto.Id, score); 
            _ = transaction.SortedSetAddAsync(RedisKeyBuilder.SurveyorsByCity(surveyorDto.CityId), surveyorDto.Id, score);  
            _ = transaction.SortedSetAddAsync(RedisKeyBuilder.SurveyorsByZone(surveyorDto.ZoneId), surveyorDto.Id, score);  
            _ = transaction.SortedSetAddAsync(RedisKeyBuilder.SurveyorsBySubzone(surveyorDto.SubzoneId), surveyorDto.Id, score);  

            if (!string.IsNullOrWhiteSpace(surveyorDto.Name))
                _ = transaction.SortedSetAddAsync(RedisKeyBuilder.SurveyorsByName(surveyorDto.Name), surveyorDto.Id, score);
             

            // 3. Remove from Old Indexes if changed
            if (oldSurveyor != null)
            {

                if (oldSurveyor.Status != surveyorDto.Status)
                    _ = transaction.SortedSetRemoveAsync(RedisKeyBuilder.SurveyorsByStatus(oldSurveyor.Status), surveyorDto.Id);  
                if (oldSurveyor.VehicleType != surveyorDto.VehicleType)
                    _ = transaction.SortedSetRemoveAsync(RedisKeyBuilder.SurveyorsByVehicleType(oldSurveyor.VehicleType), surveyorDto.Id); 

                if (oldSurveyor.CityId != surveyorDto.CityId)
                    _ = transaction.SortedSetRemoveAsync(RedisKeyBuilder.SurveyorsByCity(oldSurveyor.CityId), surveyorDto.Id); 
                if (oldSurveyor.ZoneId != surveyorDto.ZoneId)
                    _ = transaction.SortedSetRemoveAsync(RedisKeyBuilder.SurveyorsByZone(oldSurveyor.ZoneId), surveyorDto.Id); 
                if (oldSurveyor.SubzoneId != surveyorDto.SubzoneId)
                    _ = transaction.SortedSetRemoveAsync(RedisKeyBuilder.SurveyorsBySubzone(oldSurveyor.SubzoneId), surveyorDto.Id); 

                if (!string.IsNullOrWhiteSpace(oldSurveyor.Name) && oldSurveyor.Name != surveyorDto.Name)
                    _ = transaction.SortedSetRemoveAsync(RedisKeyBuilder.SurveyorsByName(oldSurveyor.Name), surveyorDto.Id); 
            }
            var committed = await transaction.ExecuteAsync();
        }
        catch (RedisException ex)
        {
            logger.LogError(ex, "Redis error while upserting Surveyor {SurveyorId}", surveyorDto.Id);
        }
    }

    //Read
    public async Task<PagedResult<SurveyorMapDto>> GetSurveyorsPaginationAsync(SurveyorFilterRequest filter, bool isCasesCountNeeded = false)
    {
        var pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
        var pageSize = filter.PageSize <= 0 ? 50 : filter.PageSize;

        var keys = ApplySurveyorFilters(filter);
        RedisKey sourceKey;

        if (keys.Count == 0)
            sourceKey = RedisKeyBuilder.AllSurveyorsIds();
        else if (keys.Count == 1)
            sourceKey = keys[0];
        else
        {
            var tempKey = RedisKeyBuilder.TempSurveyorsFilter(Guid.NewGuid().ToString("N"));
            await _db.SortedSetCombineAndStoreAsync(SetOperation.Intersect, tempKey, keys.ToArray());
            await _db.KeyExpireAsync(tempKey, TimeSpan.FromSeconds(30));
            sourceKey = tempKey;
        }

        var totalCount = await _db.SortedSetLengthAsync(sourceKey);

        int skip = (pageNumber - 1) * pageSize;
        var pagedIds = await _db.SortedSetRangeByRankAsync(
            sourceKey,
            start: skip,
            stop: skip + pageSize - 1,
            order: Order.Descending);

        var items = await GetSurveyorsByIdsAsync(pagedIds, isCasesCountNeeded);
        return new PagedResult<SurveyorMapDto>
        {
            Items = items,
            TotalCount = (int)totalCount
        };
    }
     
    public async Task<List<SurveyorMapDto>> GetSurveyorsAsync(SurveyorFilterRequest filter, bool isCasesCountNeeded = false)
    {
        var keys = ApplySurveyorFilters(filter);
        RedisKey sourceKey;

        if (keys.Count == 0)
            sourceKey = RedisKeyBuilder.AllSurveyorsIds();
        else if (keys.Count == 1)
            sourceKey = keys[0];
        else
        {
            var tempKey = RedisKeyBuilder.TempSurveyorsFilter(Guid.NewGuid().ToString("N"));
            await _db.SortedSetCombineAndStoreAsync(SetOperation.Intersect, tempKey, keys.ToArray());
            await _db.KeyExpireAsync(tempKey, TimeSpan.FromSeconds(30));
            sourceKey = tempKey;
        }

        var ids = await _db.SortedSetRangeByRankAsync(sourceKey, order: Order.Descending);
        return await GetSurveyorsByIdsAsync(ids, isCasesCountNeeded);
    }

    public async Task<SurveyorMapDto?> GetSurveyorDetailsAsync(string surveyorId, bool isCasesCountNeeded = false)
    {
        var values = await _db.HashGetAllAsync(RedisKeyBuilder.Surveyor(surveyorId));
        if (values == null || values.Length == 0) return null;

        if (!isCasesCountNeeded) return values.ToSurveyorMapDto();

        var casesCount = await _db.SortedSetLengthAsync(RedisKeyBuilder.CasesBySurveyor(surveyorId));
        return values.ToSurveyorMapDto(new Dictionary<string, long> { [surveyorId] = casesCount });
    }

    


    #region Private Helper Methods

    private async Task<List<SurveyorMapDto>> GetSurveyorsByIdsAsync(RedisValue[] ids, bool isCasesCountNeeded = false, int chunkSize = 100)
    {
        if (ids == null || ids.Length == 0) return [];

        var result = new List<SurveyorMapDto>(ids.Length);
        try
        {
            var casesCountPerSurveyorIds = isCasesCountNeeded ? await GetCasesCountBySurveyorsIdsAsync(ids.Select(id => id.ToString()).ToList()) : null;

            foreach (var chunk in ids.Chunk(chunkSize))
            {
                var batch = _db.CreateBatch();
                var tasks = chunk.Select(id => batch.HashGetAllAsync(RedisKeyBuilder.Surveyor(id!))).ToList();
                batch.Execute();

                var results = await Task.WhenAll(tasks);

                //result.AddRange(results
                //    .Where(hash => hash != null && hash.Length > 0)
                //    .Select(hash => hash.ToSurveyorMapDto()));

                foreach (var hash in results.Where(hash => hash != null && hash.Length > 0))
                {
                    result.Add(casesCountPerSurveyorIds != null
                        ? hash.ToSurveyorMapDto(casesCountPerSurveyorIds)
                        : hash.ToSurveyorMapDto()); 
                }  
            }

        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Redis error while getting surveyors");
        }
        return result;
    }
    
    private async Task<Dictionary<string, long>> GetCasesCountBySurveyorsIdsAsync(List<string> surveyorIds)
    {
        var result = new Dictionary<string, long>();
        if (surveyorIds == null || surveyorIds.Count == 0)
            return result;

        var batch = _db.CreateBatch();

        var tasks = new Dictionary<string, Task<long>>();
        foreach (var surveyorId in surveyorIds)
        {
            var key = RedisKeyBuilder.CasesBySurveyor(surveyorId);
            tasks[surveyorId] = batch.SortedSetLengthAsync(key);
        }
        batch.Execute();
        await Task.WhenAll(tasks.Values);

        foreach (var values in tasks)
            result[values.Key] = values.Value.Result;
        
        return result;
    }
    
    private static List<RedisKey> ApplySurveyorFilters(SurveyorFilterRequest filter)
    {
        var keys = new List<RedisKey>();

        if (filter.Status > 0)
            keys.Add(RedisKeyBuilder.SurveyorsByStatus(filter.Status.Value));

        if (filter.VehicleType > 0)
            keys.Add(RedisKeyBuilder.SurveyorsByVehicleType(filter.VehicleType.Value));
          
        if (filter.CityId > 0)
            keys.Add(RedisKeyBuilder.SurveyorsByCity(filter.CityId.Value));
          
        if (filter.ZoneId > 0)
            keys.Add(RedisKeyBuilder.SurveyorsByZone(filter.ZoneId.Value));
          
        if (filter.SubzoneId > 0)
            keys.Add(RedisKeyBuilder.SurveyorsBySubzone(filter.SubzoneId.Value));
          
        if (!string.IsNullOrWhiteSpace(filter.Search))
            keys.Add(RedisKeyBuilder.SurveyorsByName(filter.Search));
         
        return keys;
    }

    #endregion













    #region Old Implementation 
    public async Task UpsertAsync_V1(SurveyorMapDto surveyorDto)
    {
        var key = RedisKeyBuilder.Surveyor(surveyorDto.Id);
        var entries = new HashEntry[]
        {
            new("SurveyorId", surveyorDto.Id),
            new("Name", surveyorDto.Name),
            new("Status", (int)surveyorDto.Status),
            new("VehicleType", surveyorDto.VehicleType),
            new("AssignedCaseCount", surveyorDto.AssignedCaseCount),
            new("Latitude", surveyorDto.Latitude),
            new("Longitude", surveyorDto.Longitude),
            new("CityId", surveyorDto.CityId),
            new("ZoneId", surveyorDto.ZoneId),
            new("SubzoneId", surveyorDto.SubzoneId)
        };

        await _db.HashSetAsync(key, entries);
        //await _db.SetAddAsync(RedisKeyBuilder.ActiveSurveyors(), surveyorDto.Id);

        foreach (SurveyorStatus status in Enum.GetValues<SurveyorStatus>())
        {
            await _db.SetRemoveAsync(RedisKeyBuilder.SurveyorsByStatus((int)status), surveyorDto.Id);
        }

        await _db.SetAddAsync(RedisKeyBuilder.SurveyorsByStatus(surveyorDto.Status), surveyorDto.Id);
        await _db.SetAddAsync(RedisKeyBuilder.SurveyorsByCity(surveyorDto.CityId), surveyorDto.Id);
    }

    public async Task<List<SurveyorMapDto>> GetAllActiveAsync_V1()
    {
        var ids = await _db.SetMembersAsync(RedisKeyBuilder.AllSurveyorsIds());
        var list = new List<SurveyorMapDto>();

        foreach (var id in ids)
        {
            try
            {
                var values = await _db.HashGetAllAsync(RedisKeyBuilder.Surveyor(id!));
                if (values.Length == 0) continue;

                list.Add(new SurveyorMapDto
                {
                    Id = values.FirstOrDefault(x => x.Name == "SurveyorId").Value!,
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
    #endregion

}
