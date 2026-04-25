using EFCore.BulkExtensions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Najm.GeoLocator.Shared.Configuration.Options;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using Najm.GeoLocator.Shared.Service.Model;

public class CaseSyncService : ICaseSyncService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ICaseCacheRepository _cacheRepository;
    private readonly ILogger<CaseSyncService> _logger;
    private readonly SyncSettingsOptions _syncSettings;
    public CaseSyncService(
        IServiceProvider serviceProvider,
        ICaseCacheRepository cacheRepository,
          IOptions<SyncSettingsOptions> options,
        ILogger<CaseSyncService> logger)
    {
        _serviceProvider = serviceProvider;
        _cacheRepository = cacheRepository;
        _logger = logger;
        _syncSettings = options.Value;
    }

    public async Task<CaseSyncResult> SyncAsync(CancellationToken cancellationToken)
    {
        var result = new CaseSyncResult();

        try
        {
            // ⚡ GET ALL DATA FROM REDIS (NO LOOP)
            var cases = await _cacheRepository.GetCasesAsync(new CaseFilterRequest());

            if (cases == null || cases.Count == 0)
                return result;

            result.Total = cases.Count;

            // ⚡ CHUNK IN MEMORY
            var chunks = cases.Chunk(_syncSettings.BatchSize).ToList();

            // ⚡ PARALLEL PROCESSING
            await Parallel.ForEachAsync(
                chunks,
                new ParallelOptions
                {
                    MaxDegreeOfParallelism = _syncSettings.Parallelism
                },
                async (chunk, ct) =>
                {
                    await ProcessChunk(chunk, result, ct);
                });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Redis read failed");
            result.Errors.Add(ex.Message);
        }

        return result;
    }

    private async Task ProcessChunk(
        IEnumerable<CaseMapDto> chunk,
        CaseSyncResult result,
        CancellationToken cancellationToken)
    {
        var entities = new List<CaseEntity>(chunk.Count());

        foreach (var c in chunk)
        {
            if (string.IsNullOrWhiteSpace(c.Id))
            {
                result.Skipped++;
                continue;
            }

            entities.Add(new CaseEntity
            {
                Id = c.Id,

                CaseNumber = string.IsNullOrWhiteSpace(c.CaseNumber)
                    ? c.Id
                    : c.CaseNumber,

                Latitude = c.Latitude,
                Longitude = c.Longitude,

                CreatedTimeUtc = c.RegistrationTimeUtc,
                AssignmentTimeUtc = c.AssignmentTimeUtc,
                ArrivalTimeUtc = c.ArrivalTimeUtc,
                ClosedTimeUtc = c.ClosedTimeUtc,

                CityId = c.CityId,
                ZoneId = c.ZoneId,
                SubzoneId = c.SubzoneId,

                AssignedSurveyorId = string.IsNullOrWhiteSpace(c.AssignedSurveyorId)
                    ? null
                    : c.AssignedSurveyorId,

                Status = Enum.IsDefined(typeof(CaseStatus), c.Status)
                    ? (CaseStatus)c.Status
                    : CaseStatus.Registered,

                CaseType = Enum.IsDefined(typeof(CaseType), c.CaseType)
                    ? (CaseType)c.CaseType
                    : CaseType.Normal
            });

            result.Updated++;
        }

        if (entities.Count == 0)
            return;

        // ⚡ CREATE SCOPE
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<GeoLocatorDbContext>();

        db.ChangeTracker.AutoDetectChangesEnabled = false;

        // 🚨 IMPORTANT FIX: MUST USE TRANSACTION WITH UseTempDB
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        try
        {
            var bulkConfig = new BulkConfig
            {
                BatchSize = _syncSettings.BatchSize,
                BulkCopyTimeout = 0,
                UseTempDB = true,

                UpdateByProperties = new List<string>
                {
                    nameof(CaseEntity.Id)
                },

                PropertiesToIncludeOnUpdate = new List<string>
                {
                    nameof(CaseEntity.CaseNumber),
                    nameof(CaseEntity.Latitude),
                    nameof(CaseEntity.Longitude),
                    nameof(CaseEntity.AssignedSurveyorId),
                    nameof(CaseEntity.Status),
                    nameof(CaseEntity.CaseType),
                    nameof(CaseEntity.AssignmentTimeUtc),
                    nameof(CaseEntity.ArrivalTimeUtc),
                    nameof(CaseEntity.ClosedTimeUtc),
                    nameof(CaseEntity.CityId),
                    nameof(CaseEntity.ZoneId),
                    nameof(CaseEntity.SubzoneId)
                },

                TrackingEntities = false,
                SetOutputIdentity = false
            };

            await db.BulkInsertOrUpdateAsync(
                entities,
                bulkConfig);

            await transaction.CommitAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync(cancellationToken);

            _logger.LogError(ex, "Bulk UPSERT failed");

            throw;
        }
    }

}