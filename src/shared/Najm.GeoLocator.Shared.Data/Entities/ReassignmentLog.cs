namespace Najm.GeoLocator.Shared.Data.Entities;

public class ReassignmentLog   
{
    public int Id { get; set; } 
    public string FromSurveyorId { get; set; } = string.Empty;
    public string ToSurveyorId { get; set; } = string.Empty;
    public DateTime ReassignedAtUtc { get; set; }
    public string CaseId { get; set; } = string.Empty;
    public virtual CaseEntity? Case { get; set; } 
}
