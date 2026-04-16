namespace Najm.GeoLocator.Shared.Data.Entities;

public class AuditTrailEntity
{
    public long Id { get; set; }
    public string AuditType { get; set; } = string.Empty;
    public string EntityId { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public string? PerformedBy { get; set; }
    public DateTime PerformedAtUtc { get; set; }
    public string? Description { get; set; }
    public string? DataJson { get; set; }
}
