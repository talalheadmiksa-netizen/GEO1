using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Redis.Repositories;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

namespace Najm.GeoLocator.BusinessApi.Services;

public class MapQueryService(
    ISurveyorCacheRepository surveyorCacheRepository,
    ICaseCacheRepository caseCacheRepository)
{
    public async Task<object> GetMapStateAsync(FilterStateRequest filter, CancellationToken cancellationToken)
    {
        var surveyors = await surveyorCacheRepository.GetAllSurveyorsAsync(new SurveyorFilterRequest());
        var cases = await caseCacheRepository.GetAllCasesAsync(new CaseFilterRequest { });//all Cases returned [need filter/pagination]

        if (filter.CityId.HasValue)
        {
            surveyors = surveyors.Where(x => x.CityId == filter.CityId).ToList();
            cases = cases.Where(x => x.CityId == filter.CityId).ToList();
        }

        if (filter.ZoneId.HasValue)
        {
            surveyors = surveyors.Where(x => x.ZoneId == filter.ZoneId).ToList();
            cases = cases.Where(x => x.ZoneId == filter.ZoneId).ToList();
        }

        if (filter.SubzoneId.HasValue)
        {
            surveyors = surveyors.Where(x => x.SubzoneId == filter.SubzoneId).ToList();
            cases = cases.Where(x => x.SubzoneId == filter.SubzoneId).ToList();
        }

        if (filter.CaseType.HasValue)
        {
            cases = cases.Where(x => x.CaseType == filter.CaseType).ToList();
        }

        return new { Surveyors = surveyors, Cases = cases };
    }
}
