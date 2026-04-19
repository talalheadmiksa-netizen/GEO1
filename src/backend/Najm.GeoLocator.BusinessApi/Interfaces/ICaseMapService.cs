using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.BusinessApi.Interfaces
{
    public interface ICaseMapService
    {
        //Queries
        Task<List<CaseMapDto>> GetCasesAsync(CaseFilterRequest filter);
        Task<PagedResult<CaseMapDto>> GetCasesPaginationAsync(CaseFilterRequest filter);
        Task<CaseDetailsDto?> GetCaseDetailsAsync(string caseId);

        Task ClearAllAsync();
        //Commands
        Task<Result<object>> CreateCaseAsync(CreateCaseRequest request, CancellationToken cancellationToken);
        Task<Result<object>> AssignCaseAsync(AssignCaseRequest request, CancellationToken cancellationToken);
        Task<Result<object>> ReassignCaseAsync(ReassignCaseRequest request, CancellationToken cancellationToken);
    }
}
