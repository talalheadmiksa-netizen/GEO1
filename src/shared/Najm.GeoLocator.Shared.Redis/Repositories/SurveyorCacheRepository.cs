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
            var oldSurveyor = await GetSurveyorDetailsAsync(surveyorDto.Id, true);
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

}
