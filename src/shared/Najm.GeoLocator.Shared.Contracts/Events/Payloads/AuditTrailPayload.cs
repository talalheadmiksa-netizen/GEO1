namespace Najm.GeoLocator.Shared.Contracts.Events.Payloads;

public class AuditTrailPayload
{
    public string AuditType { get; set; } = string.Empty;
    public string EntityId { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public string? PerformedBy { get; set; }
    public DateTime PerformedAtUtc { get; set; } = DateTime.UtcNow;
    public string? Description { get; set; }
    public Dictionary<string, string?> Data { get; set; } = new();
}
