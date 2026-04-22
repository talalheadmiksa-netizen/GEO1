using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Events.Payloads;

public abstract class CaseBasePayload
{
    public string CaseId { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public CaseType CaseType { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public string? AssignedSurveyorId { get; set; }
    public string? AssignedSurveyorName { get; set; }
}

public abstract class CaseWithStatusPayload : CaseBasePayload
{
    public CaseStatus Status { get; set; }
}
public class CaseEventPayload : CaseBasePayload
{
    public CaseStatus? Status { get; set; }
    public DateTime CreatedTimeUtc { get; set; } = DateTime.UtcNow;
    public DateTime? AssignmentTimeUtc { get; set; } = DateTime.UtcNow;
    public string? Priority { get; set; }
}

public class CaseAssignedPayload : CaseWithStatusPayload
{
    public DateTime AssignmentTimeUtc { get; set; } = DateTime.UtcNow;
    public DateTime CreatedTimeUtc { get; set; } = DateTime.UtcNow;
}

public class CaseReassignedPayload : CaseWithStatusPayload
{
    public string PreviousSurveyorId { get; set; } = string.Empty;
    public string NewSurveyorId { get; set; } = string.Empty;
    public DateTime ReassignedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? AssignmentTimeUtc { get; set; } = DateTime.UtcNow;
    public DateTime? CreatedTimeUtc { get; set; } = DateTime.UtcNow;
    public string? ReasonCode { get; set; }
}

public class CaseStatusChangedPayload : CaseBasePayload
{
    public CaseStatus PreviousStatus { get; set; }
    public CaseStatus NewStatus { get; set; }
    public DateTime ChangedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ArrivalTimeUtc { get; set; }
    public DateTime? ClosedTimeUtc { get; set; }
}
public class SurveyorArrivedAtCasePayload : CaseBasePayload
{
    public string SurveyorId { get; set; } = string.Empty;
    public DateTime ArrivalTimeUtc { get; set; } = DateTime.UtcNow;
    public CaseStatus Status { get; set; } = CaseStatus.Arrived;
}