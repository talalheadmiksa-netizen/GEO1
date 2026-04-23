using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

public interface ICaseCacheRepository
{   
    //Write  
    Task UpsertAsync(CaseMapDto caseDto);

    //Read
    Task<CaseMapDto?> GetCaseDetailsAsync(string caseId);
    Task<PagedResult<CaseMapDto>> GetCasesPaginationAsync(CaseFilterRequest filter);
    Task<List<CaseMapDto>> GetCasesAsync(CaseFilterRequest filter);


    //For Test
    Task ClearAllAsync();
}
