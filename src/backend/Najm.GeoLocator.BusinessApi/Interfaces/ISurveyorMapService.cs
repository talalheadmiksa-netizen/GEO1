using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.BusinessApi.Interfaces
{
    public interface ISurveyorMapService
    {
        //Queries
        Task<List<SurveyorMapDto>> GetAllSurveyorsAsync();
        Task<List<SurveyorCaseMapDto>> GetSurveyorCasesAsync(string surveyorId);
        Task<List<ReassignmentCandidateDto>> GetAvailableSurveyorsForReassignmentAsync(string caseId);

        //Commands
        Task<Result<object>> CreateSurveyorAsync(CreateSurveyorRequest request, CancellationToken cancellationToken);

    }
}
