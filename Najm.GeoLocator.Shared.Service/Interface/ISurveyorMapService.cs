using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.Shared.Service.Interface
{
    public interface ISurveyorMapService
    {
        //Queries
        Task<SurveyorMapDto?> GetSurveyorDetailsAsync(string surveyorId);
        Task<List<SurveyorMapDto>> GetSurveyorsAsync(SurveyorFilterRequest filter);
        Task<PagedResult<SurveyorMapDto>> GetSurveyorsPaginationAsync(SurveyorFilterRequest filter);
        Task<List<ReassignmentCandidateDto>> GetAvailableSurveyorsForReassignmentAsync(string caseId);
        Task<List<LookupDto<string>>> GetSurveyorsLookupAsync();
        //Commands
        Task<SurveyorMapDto> CreateSurveyorAsync(CreateSurveyorRequest request, CancellationToken cancellationToken);
        Task<bool> UpdateSurveyorAsync(UpdateSurveyorRequest request, CancellationToken cancellationToken);

    }
}
