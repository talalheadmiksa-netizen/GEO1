using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Data; 
using Najm.GeoLocator.Shared.EventHub;

namespace Najm.GeoLocator.BusinessApi.Interfaces.Address
{
    public interface ILocationService
    {
        Task<List<CityDto>> GetCitiesAsync();
        Task<List<ZoneDto>> GetZonesAsync();
        Task<List<SubzoneDto>> GetSubzonesAsync();
        Task<List<ZoneDto>> GetZonesByCityIdAsync(int cityId);
        Task<List<SubzoneDto>> GetSubzonesByZoneIdAsync(int zoneId);
    }


    public class LocationService(
                    GeoLocatorDbContext dbContext,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<CaseCommandService> logger) : ILocationService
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
                    ShortName = x.ShortName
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
                    ArabicName = x.ArabicName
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
                    ArabicName = x.ArabicName
                })
                .OrderBy(x => x.EnglishName)
                .ToListAsync();
        }
    }
}
