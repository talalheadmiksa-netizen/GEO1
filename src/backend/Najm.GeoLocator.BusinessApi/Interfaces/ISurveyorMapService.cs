using Najm.GeoLocator.Shared.Contracts.Dtos;

namespace Najm.GeoLocator.BusinessApi.Interfaces
{
    public interface ISurveyorMapService
    {
        Task<List<SurveyorMapDto>> GetSurveyorsOnMapAsync();
        Task<List<SurveyorCaseMapDto>> GetSurveyorCasesAsync(string surveyorId);
        Task<List<ReassignmentCandidateDto>> GetAvailableSurveyorsForReassignmentAsync(string caseId);
        Task<bool> ReassignCaseAsync(string caseId, string newSurveyorId);
    }
}
