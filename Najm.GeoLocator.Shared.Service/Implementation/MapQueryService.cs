using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

namespace Najm.GeoLocator.Shared.Service.Implementation;

public class MapQueryService(
    ISurveyorCacheRepository surveyorCacheRepository,
    ICaseCacheRepository caseCacheRepository)
{
    public async Task<object> GetMapStateAsync(FilterStateRequest filter, CancellationToken cancellationToken)
    {
        var surveyors = await surveyorCacheRepository.GetSurveyorsAsync(new SurveyorFilterRequest
        {
            CityId = filter.CityId,
            ZoneId = filter.ZoneId,
            SubzoneId = filter.SubzoneId,

        });
        var cases = await caseCacheRepository.GetCasesAsync(new CaseFilterRequest
        {
            CaseType = filter.CaseType,
            CityId = filter.CityId,
            ZoneId = filter.ZoneId,
            SubzoneId = filter.SubzoneId,
        }); 
        return new { Surveyors = surveyors, Cases = cases };
    }
}
