using Najm.GeoLocator.Shared.Contracts.Dtos;

namespace Najm.GeoLocator.BusinessApi.Services;

public interface ISimulatorControlClient
{
    void SendCaseCreated(CaseMapDto caseDto);
    void SendCaseUpdated(CaseMapDto caseDto);
    void SendCaseAssigned(CaseMapDto caseDto, string surveyorId);
    void SendSurveyorCreated(SurveyorMapDto surveyorDto);
    void SendSurveyorUpdated(SurveyorMapDto surveyorDto);
    void SendSurveyorStatusChanged(SurveyorMapDto surveyorDto);
}
