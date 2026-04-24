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
            var filter = new SurveyorFilterRequest();
            var surveyors = await _surveyorCacheRepository.GetSurveyorsAsync(filter);
            result.Total = surveyors?.Count ?? 0;

            foreach (var s in surveyors)
            {
                if (cancellationToken.IsCancellationRequested) break;

                if (string.IsNullOrWhiteSpace(s.Id))
                {
                    result.Skipped++;
                    continue;
                }

                if (!IsValidLocation(s.Latitude, s.Longitude))
                {
                    result.Skipped++;
                    _logger.LogWarning("Skipping surveyor {SurveyorId} due to invalid coordinates Latitude={Latitude} Longitude={Longitude}", s.Id, s.Latitude, s.Longitude);
                    continue;
                }

                try
                {
                    var entity = await _dbContext.Surveyors.FirstOrDefaultAsync(x => x.Id == s.Id, cancellationToken);
                    if (entity is null)
                    {
                        entity = new SurveyorEntity
                        {
                            Id = s.Id,
                            Name = string.IsNullOrWhiteSpace(s.Name) ? s.Id : s.Name,
                            VehicleType = Enum.IsDefined(typeof(VehicleType), s.VehicleType) ? (VehicleType)s.VehicleType : VehicleType.Car
                        };
                        _dbContext.Surveyors.Add(entity);
                    }

                    // Map properties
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

                    await _dbContext.SaveChangesAsync(cancellationToken);
                    result.Updated++;
                }
                catch (Exception ex)
                {
                    result.Errors.Add($"{s.Id}: {ex.Message}");
                    _logger.LogError(ex, "Error updating surveyor {SurveyorId}", s.Id);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error reading surveyors from Redis");
            result.Errors.Add("ReadFailure: " + ex.Message);
        }

        return result;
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
    public List<string> Errors { get; } = new List<string>();
}
