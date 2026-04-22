using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Redis.Extensions;
using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis.Repositories;

public class CaseCacheRepository(IRedisConnectionFactory connectionFactory, ILogger<CaseCacheRepository> logger)
{
    private readonly IDatabase _db = connectionFactory.GetDatabase();
      
    #region Old Implementation
    public async Task UpsertAsync_v1(CaseMapDto @case)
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
            await _db.SetAddAsync(RedisKeyBuilder.CasesBySurveyor(@case.AssignedSurveyorId), @case.Id);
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
    #endregion


    //Write  
    public async Task UpsertAsync(CaseMapDto caseDto, int? previousStatus = null, string? previousSurveyorId = null)
    {
        try
        {
            double score = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(); 
            var batch = _db.CreateBatch();
            var tasks = new List<Task>();

            // 1. Hash — case payload
            tasks.Add(batch.HashSetAsync(RedisKeyBuilder.Case(caseDto.Id), caseDto.ToRedisHashEntry()));

            // 2. Sorted Indexes
            tasks.Add(batch.SortedSetAddAsync(RedisKeyBuilder.AllCasesIds(), caseDto.Id, score)); 
            tasks.Add(batch.SortedSetAddAsync(RedisKeyBuilder.CasesByCity(caseDto.CityId), caseDto.Id, score)); 

            if (previousStatus.HasValue && previousStatus.Value != caseDto.Status)
                tasks.Add(batch.SortedSetRemoveAsync(RedisKeyBuilder.CasesByStatus(previousStatus.Value), caseDto.Id));

            tasks.Add(batch.SortedSetAddAsync(RedisKeyBuilder.CasesByStatus(caseDto.Status), caseDto.Id, score));
             
            if (!string.IsNullOrWhiteSpace(previousSurveyorId) && previousSurveyorId != caseDto.AssignedSurveyorId)
                tasks.Add(batch.SortedSetRemoveAsync(RedisKeyBuilder.CasesBySurveyor(previousSurveyorId), caseDto.Id));

            if (!string.IsNullOrWhiteSpace(caseDto.AssignedSurveyorId))
                tasks.Add(batch.SortedSetAddAsync(RedisKeyBuilder.CasesBySurveyor(caseDto.AssignedSurveyorId), caseDto.Id, score));

            batch.Execute();
            await Task.WhenAll(tasks);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Redis error while Upserting cases");
        }

    }


    //Read
    public async Task<CaseMapDto?> GetCaseDetailsAsync(string caseId)
    {
        var values = await _db.HashGetAllAsync(RedisKeyBuilder.Case(caseId));
        if (values == null || values.Length == 0)  return null;

        return values.ToCaseMapDto();
    }

    public async Task<List<CaseMapDto>> GetCasesByStatusAsync(int status)
    {
        var ids = await _db.SortedSetRangeByRankAsync(RedisKeyBuilder.CasesByStatus(status),
                                                        start: 0, stop: 1000,
                                                        order: Order.Descending);
        return await GetCasesByIdsAsync(ids); 
    }

    public async Task<List<CaseMapDto>> GetCasesByCityIdAsync(int cityId)
    {
        var ids = await _db.SortedSetRangeByRankAsync(RedisKeyBuilder.CasesByCity(cityId),
                                                        start: 0, stop: 1000,
                                                        order: Order.Descending);
        return await GetCasesByIdsAsync(ids); 
    }

    public async Task<List<CaseMapDto>> GetCasesBySurveyorIdAsync(string surveyorId)
    {
        var ids = await _db.SortedSetRangeByRankAsync(RedisKeyBuilder.CasesBySurveyor(surveyorId),
                                                        start: 0, stop: 1000,
                                                        order: Order.Descending);
        return await GetCasesByIdsAsync(ids); 
    }
     
    public async Task<PagedResult<CaseMapDto>> GetCasesAsync(CaseFilterRequest filter)
    {
        var keys = new List<RedisKey>();

        if (filter.Status > 0)
            keys.Add(RedisKeyBuilder.CasesByStatus(filter.Status.Value));

        if (filter.CityId > 0)
            keys.Add(RedisKeyBuilder.CasesByCity(filter.CityId.Value));

        if (!string.IsNullOrWhiteSpace(filter.AssignedSurveyorId))
            keys.Add(RedisKeyBuilder.CasesBySurveyor(filter.AssignedSurveyorId));

        var pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
        var pageSize = filter.PageSize <= 0 ? 50 : filter.PageSize;

        RedisKey sourceKey;

        if (keys.Count == 0)
        {
            sourceKey = RedisKeyBuilder.AllCasesIds();
        }
        else if (keys.Count == 1)
        {
            sourceKey = keys[0];
        }
        else
        {
            var tempKey = RedisKeyBuilder.TempCasesFilter(Guid.NewGuid().ToString("N"));
            await _db.SortedSetCombineAndStoreAsync(SetOperation.Intersect, tempKey, keys.ToArray());
            await _db.KeyExpireAsync(tempKey, TimeSpan.FromSeconds(30));
            sourceKey = tempKey;
        }

        // total count
        var totalCount = await _db.SortedSetLengthAsync(sourceKey);

        // pagination
        int skip = (pageNumber - 1) * pageSize;

        var pagedIds = await _db.SortedSetRangeByRankAsync(
            sourceKey,
            start: skip,
            stop: skip + pageSize - 1,
            order: Order.Descending); 

        // fetch data
        var items = await GetCasesByIdsAsync(pagedIds);

        return new PagedResult<CaseMapDto>
        {
            Items = items,
            TotalCount = (int)totalCount
        };
    }

  

    public async Task<List<CaseMapDto>> GetAllCasesAsync(CaseFilterRequest filter)
    {
        var keys = new List<RedisKey>();

        if (filter.Status > 0)
            keys.Add(RedisKeyBuilder.CasesByStatus(filter.Status.Value));

        if (filter.CityId > 0)
            keys.Add(RedisKeyBuilder.CasesByCity(filter.CityId.Value));

        if (!string.IsNullOrWhiteSpace(filter.AssignedSurveyorId))
            keys.Add(RedisKeyBuilder.CasesBySurveyor(filter.AssignedSurveyorId));

        RedisKey sourceKey;

        if (keys.Count == 0)
        {
            sourceKey = RedisKeyBuilder.AllCasesIds();
        }
        else if (keys.Count == 1)
        {
            sourceKey = keys[0];
        }
        else
        {
            var tempKey = RedisKeyBuilder.TempCasesFilter(Guid.NewGuid().ToString("N"));

            await _db.SortedSetCombineAndStoreAsync(
                SetOperation.Intersect,
                tempKey,
                keys.ToArray());

            await _db.KeyExpireAsync(tempKey, TimeSpan.FromSeconds(30));

            sourceKey = tempKey;
        }

        var ids = await _db.SortedSetRangeByRankAsync(
            sourceKey,
            order: Order.Descending);

        return await GetCasesByIdsAsync(ids);
    }

    #region Private Helper Methods

    private async Task<List<CaseMapDto>> GetCasesByIdsAsync(RedisValue[] ids, int chunkSize = 100)
    {
        if (ids == null || ids.Length == 0) return [];

        var result = new List<CaseMapDto>(ids.Length);
        try
        {
            foreach (var chunk in ids.Chunk(chunkSize))
            {
                var batch = _db.CreateBatch();
                var tasks = chunk.Select(id => batch.HashGetAllAsync(RedisKeyBuilder.Case(id!))).ToList();
                batch.Execute();

                var results = await Task.WhenAll(tasks);

                result.AddRange(results
                    .Where(hash => hash != null && hash.Length > 0)
                    .Select(hash => hash.ToCaseMapDto()));
            }

        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Redis error while getting cases"); 
        }
        return result;
    }


    #endregion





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
