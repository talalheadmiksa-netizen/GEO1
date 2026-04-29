using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Events;
using System.Net.Http.Json;

namespace Najm.GeoLocator.BusinessApi.Services;

public sealed class SimulatorControlClient : ISimulatorControlClient, IDisposable
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<SimulatorControlClient> _logger;
    private readonly bool _enabled;
    private readonly string _actionsUrl;

    public SimulatorControlClient(IConfiguration configuration, ILogger<SimulatorControlClient> logger)
    {
        _logger = logger;
        _enabled = bool.TryParse(configuration["SimulatorControl:Enabled"], out var enabled) && enabled;

        var baseUrl = (configuration["SimulatorControl:BaseUrl"] ?? string.Empty).TrimEnd('/');
        _actionsUrl = string.IsNullOrWhiteSpace(baseUrl) ? string.Empty : $"{baseUrl}/api/simulator/actions";

        var timeoutMs = int.TryParse(configuration["SimulatorControl:TimeoutMilliseconds"], out var parsed)
            ? parsed
            : 1500;

        _httpClient = new HttpClient
        {
            Timeout = TimeSpan.FromMilliseconds(Math.Max(250, timeoutMs))
        };
    }

    public void SendCaseCreated(CaseMapDto caseDto)
    {
        _ = SendAsync(BuildCaseCommand(EventTypes.CaseCreated, "createCase", caseDto));
    }

    public void SendCaseUpdated(CaseMapDto caseDto)
    {
        _ = SendAsync(BuildCaseCommand(EventTypes.CaseStatusChanged, "changeCaseStatus", caseDto));
    }

    public void SendCaseAssigned(CaseMapDto caseDto, string surveyorId)
    {
        _ = SendAsync(BuildCaseCommand(EventTypes.CaseAssigned, "assignCase", caseDto, surveyorId));
    }

    public void SendSurveyorCreated(SurveyorMapDto surveyorDto)
    {
        _ = SendAsync(BuildSurveyorCommand(EventTypes.SurveyorCreated, "createSurveyor", surveyorDto));
    }

    public void SendSurveyorUpdated(SurveyorMapDto surveyorDto)
    {
        _ = SendAsync(BuildSurveyorCommand(EventTypes.SurveyorUpdated, "createSurveyor", surveyorDto));
    }

    public void SendSurveyorStatusChanged(SurveyorMapDto surveyorDto)
    {
        _ = SendAsync(BuildSurveyorCommand(EventTypes.SurveyorStatusChanged, "changeSurveyorStatus", surveyorDto));
    }

    public void Dispose()
    {
        _httpClient.Dispose();
    }

    private async Task SendAsync(object command)
    {
        if (!_enabled || string.IsNullOrWhiteSpace(_actionsUrl))
        {
            return;
        }

        try
        {
            using var response = await _httpClient.PostAsJsonAsync(_actionsUrl, command);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Simulator control command returned HTTP {StatusCode}.",
                    (int)response.StatusCode);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Simulator control command failed.");
        }
    }

    private static object BuildCaseCommand(
        string eventType,
        string action,
        CaseMapDto caseDto,
        string? surveyorId = null)
    {
        var assignedSurveyorId = !string.IsNullOrWhiteSpace(surveyorId)
            ? surveyorId
            : caseDto.AssignedSurveyorId;

        return new
        {
            commandId = Guid.NewGuid().ToString("N"),
            action,
            eventType,
            entityType = "Case",
            entityId = caseDto.Id,
            caseId = caseDto.Id,
            surveyorId = assignedSurveyorId,
            caseStatus = caseDto.Status,
            status = caseDto.Status,
            payload = new
            {
                caseId = caseDto.Id,
                caseNumber = caseDto.CaseNumber,
                caseType = caseDto.CaseType,
                status = caseDto.Status,
                caseStatus = caseDto.Status,
                latitude = caseDto.Latitude,
                longitude = caseDto.Longitude,
                cityId = caseDto.CityId,
                zoneId = caseDto.ZoneId,
                subzoneId = caseDto.SubzoneId,
                assignedSurveyorId,
                surveyorId = assignedSurveyorId,
                createdTimeUtc = caseDto.RegistrationTimeUtc,
                assignmentTimeUtc = caseDto.AssignmentTimeUtc,
                arrivalTimeUtc = caseDto.ArrivalTimeUtc,
                closedTimeUtc = caseDto.ClosedTimeUtc,
                priority = caseDto.Priority
            }
        };
    }

    private static object BuildSurveyorCommand(
        string eventType,
        string action,
        SurveyorMapDto surveyorDto)
    {
        return new
        {
            commandId = Guid.NewGuid().ToString("N"),
            action,
            eventType,
            entityType = "Surveyor",
            entityId = surveyorDto.Id,
            surveyorId = surveyorDto.Id,
            surveyorStatus = surveyorDto.Status,
            status = surveyorDto.Status,
            payload = new
            {
                surveyorId = surveyorDto.Id,
                id = surveyorDto.Id,
                name = surveyorDto.Name,
                status = surveyorDto.Status,
                surveyorStatus = surveyorDto.Status,
                vehicleType = surveyorDto.VehicleType,
                latitude = surveyorDto.Latitude,
                longitude = surveyorDto.Longitude,
                cityId = surveyorDto.CityId,
                cityNameAr = surveyorDto.CityNameAr,
                cityNameEn = surveyorDto.CityNameEn,
                zoneId = surveyorDto.ZoneId,
                zoneNameAr = surveyorDto.ZoneNameAr,
                zoneNameEn = surveyorDto.ZoneNameEn,
                subzoneId = surveyorDto.SubzoneId,
                subZoneNameAr = surveyorDto.SubZoneNameAr,
                subZoneNameEn = surveyorDto.SubZoneNameEn,
                assignedCaseCount = surveyorDto.AssignedCaseCount,
                lastLocationUpdateUtc = surveyorDto.LastLocationUpdateUtc
            }
        };
    }
}
