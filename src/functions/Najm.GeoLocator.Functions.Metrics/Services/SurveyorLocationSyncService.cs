using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

namespace Najm.GeoLocator.Functions.Metrics.Services;

public class SurveyorLocationSyncService
{
    private const int BatchSize = 500; // 🔥 tune this (200–1000 depending on load)

    private readonly GeoLocatorDbContext _dbContext;
    private readonly ISurveyorCacheRepository _surveyorCacheRepository;
    private readonly ILogger<SurveyorLocationSyncService> _logger;

    public SurveyorLocationSyncService(
        GeoLocatorDbContext dbContext,
        ISurveyorCacheRepository surveyorCacheRepository,
        ILogger<SurveyorLocationSyncService> logger)
    {
        _dbContext = dbContext;
        _surveyorCacheRepository = surveyorCacheRepository;
        _logger = logger;
    }

    public async Task<SurveyorSyncResult> SyncAsync(CancellationToken cancellationToken)
    {
        var result = new SurveyorSyncResult();

        try
        {
            var surveyors = await _surveyorCacheRepository.GetSurveyorsAsync(new SurveyorFilterRequest());
            result.Total = surveyors?.Count ?? 0;

            if (surveyors == null || surveyors.Count == 0)
                return result;

            // 🔥 Process in chunks
            foreach (var chunk in surveyors.Chunk(BatchSize))
            {
                if (cancellationToken.IsCancellationRequested)
                    break;

                await ProcessChunk(chunk, result, cancellationToken);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error reading surveyors from Redis");
            result.Errors.Add("ReadFailure: " + ex.Message);
        }

        return result;
    }

    private async Task ProcessChunk(
        IEnumerable<SurveyorMapDto> chunk,
        SurveyorSyncResult result,
        CancellationToken cancellationToken)
    {
        // 1. Filter valid surveyors
        var validSurveyors = new List<SurveyorMapDto>();

        foreach (var s in chunk)
        {
            if (string.IsNullOrWhiteSpace(s.Id))
            {
                result.Skipped++;
                continue;
            }

            if (!IsValidLocation(s.Latitude, s.Longitude))
            {
                result.Skipped++;
                _logger.LogWarning(
                    "Skipping surveyor {SurveyorId} due to invalid coordinates Latitude={Latitude} Longitude={Longitude}",
                    s.Id, s.Latitude, s.Longitude);
                continue;
            }

            validSurveyors.Add(s);
        }

        if (validSurveyors.Count == 0)
            return;

        // 2. Load existing from DB (ONE query per chunk)
        var ids = validSurveyors.Select(x => x.Id).ToList();

        var existingSurveyors = await _dbContext.Surveyors
            .Where(x => ids.Contains(x.Id))
            .ToDictionaryAsync(x => x.Id, cancellationToken);

        // 3. Upsert in memory
        foreach (var s in validSurveyors)
        {
            try
            {
                if (!existingSurveyors.TryGetValue(s.Id, out var entity))
                {
                    entity = new SurveyorEntity
                    {
                        Id = s.Id,
                        Name = string.IsNullOrWhiteSpace(s.Name) ? s.Id : s.Name,
                        VehicleType = Enum.IsDefined(typeof(VehicleType), s.VehicleType)
                            ? (VehicleType)s.VehicleType
                            : VehicleType.Car
                    };

                    _dbContext.Surveyors.Add(entity);
                    existingSurveyors[s.Id] = entity;
                }

                MapSurveyor(entity, s);

                result.Updated++;
            }
            catch (Exception ex)
            {
                result.Errors.Add($"{s.Id}: {ex.Message}");
                _logger.LogError(ex, "Error processing surveyor {SurveyorId}", s.Id);
            }
        }

        // 4. Save per chunk (🔥 important)
        await _dbContext.SaveChangesAsync(cancellationToken);

        // 🔥 Optional: clear tracking to avoid memory bloat
        _dbContext.ChangeTracker.Clear();
    }

    private static void MapSurveyor(SurveyorEntity entity, SurveyorMapDto s)
    {
        entity.Latitude = s.Latitude;
        entity.Longitude = s.Longitude;
        entity.LastLocationUpdateUtc = s.LastLocationUpdateUtc ?? DateTime.UtcNow;

        if (Enum.IsDefined(typeof(SurveyorStatus), s.Status))
            entity.Status = (SurveyorStatus)s.Status;

        if (Enum.IsDefined(typeof(VehicleType), s.VehicleType))
            entity.VehicleType = (VehicleType)s.VehicleType;

        entity.CityId = s.CityId;
        entity.ZoneId = s.ZoneId;
        entity.SubzoneId = s.SubzoneId;
    }

    private static bool IsValidLocation(double latitude, double longitude)
    {
        if (double.IsNaN(latitude) || double.IsNaN(longitude)) return false;
        if (latitude < -90 || latitude > 90) return false;
        if (longitude < -180 || longitude > 180) return false;
        return true;
    }
}

public class SurveyorSyncResult
{
    public int Total { get; set; }
    public int Updated { get; set; }
    public int Skipped { get; set; }
    public List<string> Errors { get; } = new();
}