using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Redis.Repositories;

namespace Najm.GeoLocator.BusinessApi.Services;

public class MapQueryService(
    SurveyorCacheRepository surveyorCacheRepository,
    CaseCacheRepository caseCacheRepository)
{
    public async Task<object> GetMapStateAsync(FilterStateRequest filter, CancellationToken cancellationToken)
    {
        var surveyors = await surveyorCacheRepository.GetAllActiveAsync();
        var cases = await caseCacheRepository.GetAllActiveAsync();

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

        if (!string.IsNullOrWhiteSpace(filter.CaseType))
        {
            cases = cases.Where(x => x.CaseType.Equals(filter.CaseType, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        return new { Surveyors = surveyors, Cases = cases };
    }
}
