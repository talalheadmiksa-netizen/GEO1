using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Events.Payloads;

public class CaseCreatedPayload
{
    public string CaseId { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public CaseType CaseType { get; set; }
    public CaseStatus? Status { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public DateTime CreatedTimeUtc { get; set; } = DateTime.UtcNow;
    public string? AssignedSurveyorId { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public string? Priority { get; set; }
}

public class CaseAssignedPayload
{
    public string CaseId { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public CaseType CaseType { get; set; } = CaseType.Normal;
    public CaseStatus Status { get; set; } = CaseStatus.Assigned;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string AssignedSurveyorId { get; set; } = string.Empty;
    public string? AssignedSurveyorName { get; set; }
    public DateTime AssignmentTimeUtc { get; set; } = DateTime.UtcNow;
    public DateTime CreatedTimeUtc { get; set; } = DateTime.UtcNow;
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
}

public class CaseReassignedPayload
{
    public string CaseId { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public CaseType CaseType { get; set; } = CaseType.Normal;
    public CaseStatus Status { get; set; } = CaseStatus.Assigned;
    public string PreviousSurveyorId { get; set; } = string.Empty;
    public string NewSurveyorId { get; set; } = string.Empty;
    public string AssignedSurveyorId { get; set; } = string.Empty;
    public string? AssignedSurveyorName { get; set; }
    public DateTime ReassignedAtUtc { get; set; } = DateTime.UtcNow;
    public string? ReasonCode { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
}

public class CaseStatusChangedPayload
{
    public string CaseId { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public CaseStatus PreviousStatus { get; set; }
    public CaseStatus NewStatus { get; set; }
    public string? AssignedSurveyorId { get; set; }
    public DateTime ChangedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ArrivalTimeUtc { get; set; }
    public DateTime? ClosedTimeUtc { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
}

public class SurveyorArrivedAtCasePayload
{
    public string CaseId { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public string SurveyorId { get; set; } = string.Empty;
    public DateTime ArrivalTimeUtc { get; set; } = DateTime.UtcNow;
    public CaseStatus Status { get; set; } = CaseStatus.Arrived;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
}
