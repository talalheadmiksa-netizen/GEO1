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
using System.Runtime;

public class SurveyorSyncService : ISurveyorSyncService
{

    private readonly IServiceProvider _serviceProvider;
    private readonly ISurveyorCacheRepository _cacheRepository;
    private readonly ILogger<SurveyorSyncService> _logger;
    private readonly SyncSettingsOptions _syncSettings;

    public SurveyorSyncService(
        IServiceProvider serviceProvider,
        ISurveyorCacheRepository cacheRepository,
         IOptions<SyncSettingsOptions> options,
        ILogger<SurveyorSyncService> logger)
    {
        _serviceProvider = serviceProvider;
        _cacheRepository = cacheRepository;
        _logger = logger;
        _syncSettings = options.Value;
    }

    public async Task<SurveyorSyncResult> SyncAsync(CancellationToken cancellationToken)
    {
        var result = new SurveyorSyncResult();

        try
        {
            // ✅ GET ALL REDIS DATA (NO PAGING LOOP)
            var surveyors = await _cacheRepository.GetSurveyorsAsync(new SurveyorFilterRequest());

            if (surveyors == null || surveyors.Count == 0)
                return result;

            result.Total = surveyors.Count;

            // ✅ CHUNK IN MEMORY
            var chunks = surveyors.Chunk(_syncSettings.BatchSize).ToList();

            // ✅ PARALLEL PROCESSING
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
            _logger.LogError(ex, "Redis read failed for surveyors");
            result.Errors.Add(ex.Message);
        }

        return result;
    }

    private async Task ProcessChunk(
        IEnumerable<SurveyorMapDto> chunk,
        SurveyorSyncResult result,
        CancellationToken cancellationToken)
    {
        var entities = new List<SurveyorEntity>(chunk.Count());

        foreach (var s in chunk)
        {
            if (string.IsNullOrWhiteSpace(s.Id))
            {
                result.Skipped++;
                continue;
            }

            entities.Add(new SurveyorEntity
            {
                // 🔥 PRIMARY KEY
                Id = s.Id,

                // 🔥 FULL OVERWRITE = latest Redis wins
                Name = string.IsNullOrWhiteSpace(s.Name) ? s.Id : s.Name,
                Latitude = s.Latitude,
                Longitude = s.Longitude,
                LastLocationUpdateUtc = s.LastLocationUpdateUtc ?? DateTime.UtcNow,

                CityId = s.CityId,
                ZoneId = s.ZoneId,
                SubzoneId = s.SubzoneId,

                Status = Enum.IsDefined(typeof(SurveyorStatus), s.Status)
                    ? (SurveyorStatus)s.Status
                    : SurveyorStatus.Active,

                VehicleType = Enum.IsDefined(typeof(VehicleType), s.VehicleType)
                    ? (VehicleType)s.VehicleType
                    : VehicleType.Car
            });

            result.Updated++;
        }

        if (entities.Count == 0)
            return;

        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<GeoLocatorDbContext>();

        db.ChangeTracker.AutoDetectChangesEnabled = false;

        // 🚨 CRITICAL FIX: REQUIRED when UseTempDB = true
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
                    nameof(SurveyorEntity.Id)
                },

                PropertiesToIncludeOnUpdate = new List<string>
                {
                    nameof(SurveyorEntity.Name),
                    nameof(SurveyorEntity.Latitude),
                    nameof(SurveyorEntity.Longitude),
                    nameof(SurveyorEntity.LastLocationUpdateUtc),
                    nameof(SurveyorEntity.Status),
                    nameof(SurveyorEntity.VehicleType),
                    nameof(SurveyorEntity.CityId),
                    nameof(SurveyorEntity.ZoneId),
                    nameof(SurveyorEntity.SubzoneId)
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
            _logger.LogError(ex, "Surveyor bulk UPSERT failed");
            throw;
        }
    }
}