using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

public interface ISurveyorCacheRepository
{
    //Write  
    Task UpsertAsync(SurveyorMapDto surveyorDto);

    //Read
    Task<SurveyorMapDto?> GetSurveyorDetailsAsync(string surveyorId);
    Task<PagedResult<SurveyorMapDto>> GetSurveyorsPaginationAsync(SurveyorFilterRequest filter);
    Task<List<SurveyorMapDto>> GetSurveyorsAsync(SurveyorFilterRequest filter);
}
