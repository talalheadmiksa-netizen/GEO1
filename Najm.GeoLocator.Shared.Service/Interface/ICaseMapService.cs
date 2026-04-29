using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.Shared.Service.Interface
{
    public interface ICaseMapService
    {
        //Queries
        Task<CaseMapDto?> GetCaseDetailsAsync(string caseId);
        Task<List<CaseMapDto>> GetCasesAsync(CaseFilterRequest filter);
        Task<PagedResult<CaseMapDto>> GetCasesPaginationAsync(CaseFilterRequest filter);
        Task<List<CaseMapDto>> GetCasesBySurveyorIdAsync(string surveyorId);
        Task<List<LookupDto<string>>> GetCasesLookupAsync();

        //Commands
        Task<CaseMapDto> CreateCaseAsync(CreateCaseRequest request, CancellationToken cancellationToken);
        Task<bool> UpdateCaseAsync(UpdateCaseRequest request, CancellationToken cancellationToken);
        Task<Result<object>> AssignCaseAsync(AssignCaseRequest request, CancellationToken cancellationToken);
    }
}
