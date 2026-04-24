using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

public interface ISurveyorCacheRepository
{
    //Write  
    Task UpsertAsync(SurveyorMapDto surveyorDto);

    //Read
    Task<SurveyorMapDto?> GetSurveyorDetailsAsync(string surveyorId, bool isCasesCountNeeded = false);
    Task<PagedResult<SurveyorMapDto>> GetSurveyorsPaginationAsync(SurveyorFilterRequest filter, bool isCasesCountNeeded = false);
    Task<List<SurveyorMapDto>> GetSurveyorsAsync(SurveyorFilterRequest filter, bool isCasesCountNeeded = false);
    //Task<Dictionary<string, long>> GetCasesCountBySurveyorsIdsAsync(List<string> surveyorIds);
}
