using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Data.Entities;

public class CaseEntity
{
    public string Id { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public string CaseType { get; set; } = "Normal";
    public CaseStatus Status { get; set; } = CaseStatus.Registered;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string? AssignedSurveyorId { get; set; }
    public DateTime CreatedTimeUtc { get; set; } = DateTime.UtcNow;
    public DateTime? AssignmentTimeUtc { get; set; }
    public DateTime? ArrivalTimeUtc { get; set; }
    public DateTime? ClosedTimeUtc { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public string? SurveyorId { get; set; }
    public virtual SurveyorEntity? Surveyor { get; set; }
    public virtual ICollection<ReassignmentLog>? ReassignmentLogs { get; set; }
     
}
