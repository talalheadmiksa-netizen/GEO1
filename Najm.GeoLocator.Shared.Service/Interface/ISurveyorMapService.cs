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

        //Commands
        Task<Result<object>> CreateSurveyorAsync(CreateSurveyorRequest request, CancellationToken cancellationToken);

    }
}
