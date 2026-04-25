using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.EventHub;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.Shared.Service.Implementation
{
    public class LookupLocationService(
                    GeoLocatorDbContext dbContext,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<LookupLocationService> logger) : ILookupLocationService
    {

        public async Task<List<CityDto>> GetCitiesAsync()
        {
            return await dbContext.Cities
                .Where(x => x.IsActive)
                .Select(x => new CityDto
                {
                    Id = x.Id,
                    EnglishName = x.EnglishName,
                    ArabicName = x.ArabicName,
                    ShortName = x.ShortName,
                    Latitude = x.Latitude,
                    Longitude = x.Longitude,
                })
                .OrderBy(x => x.EnglishName)
                .ToListAsync();
        }

        public async Task<List<ZoneDto>> GetZonesAsync()
        {
            return await dbContext.Zones
                .Where(x => x.IsActive)
                .Select(x => new ZoneDto
                {
                    Id = x.Id,
                    EnglishName = x.EnglishName,
                    ArabicName = x.ArabicName,
                    Latitude = x.Latitude,
                    Longitude = x.Longitude,
                })
                .OrderBy(x => x.EnglishName)
                .ToListAsync();
        }

        public async Task<List<SubzoneDto>> GetSubzonesAsync()
        {
            return await dbContext.Subzones
                .Where(x => x.IsActive)
                .Select(x => new SubzoneDto
                {
                    Id = x.Id,
                    EnglishName = x.EnglishName,
                    ArabicName = x.ArabicName,
                    Latitude = x.Latitude,
                    Longitude = x.Longitude,
                })
                .OrderBy(x => x.EnglishName)
                .ToListAsync();
        }

        public async Task<List<ZoneDto>> GetZonesByCityIdAsync(int cityId)
        {
            return await dbContext.Zones
                .Where(x => x.CityId == cityId && x.IsActive)
                .Select(x => new ZoneDto
                {
                    Id = x.Id,
                    EnglishName = x.EnglishName,
                    ArabicName = x.ArabicName,
                    Latitude = x.Latitude,
                    Longitude = x.Longitude
                })
                .OrderBy(x => x.EnglishName)
                .ToListAsync();
        }

        public async Task<List<SubzoneDto>> GetSubzonesByZoneIdAsync(int zoneId)
        {
            return await dbContext.Subzones
                .Where(x => x.ZoneId == zoneId && x.IsActive)
                .Select(x => new SubzoneDto
                {
                    Id = x.Id,
                    EnglishName = x.EnglishName,
                    ArabicName = x.ArabicName,
                    Latitude = x.Latitude,
                    Longitude = x.Longitude,
                })
                .OrderBy(x => x.EnglishName)
                .ToListAsync();
        }
    }
}
