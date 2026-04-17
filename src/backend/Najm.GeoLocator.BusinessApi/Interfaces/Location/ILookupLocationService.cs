using Najm.GeoLocator.Shared.Contracts.Dtos;

namespace Najm.GeoLocator.BusinessApi.Interfaces.Address
{
    public interface ILookupLocationService
    {
        Task<List<CityDto>> GetCitiesAsync();
        Task<List<ZoneDto>> GetZonesAsync();
        Task<List<SubzoneDto>> GetSubzonesAsync();
        Task<List<ZoneDto>> GetZonesByCityIdAsync(int cityId);
        Task<List<SubzoneDto>> GetSubzonesByZoneIdAsync(int zoneId);
    }
}
