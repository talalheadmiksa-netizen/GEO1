namespace Najm.GeoLocator.Shared.Contracts.Events;

/// <summary>
/// Shared event envelope used by APIs, functions, and simulator. All event processing hangs off this model.
/// </summary>
public class EventEnvelope<TPayload>
{
    public string EventId { get; set; } = Guid.NewGuid().ToString("N");
    public string EventType { get; set; } = string.Empty;
    public string EventVersion { get; set; } = "1.0";
    public DateTime OccurredAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime PublishedAtUtc { get; set; } = DateTime.UtcNow;
    public EventSource Source { get; set; } = new();
    public string CorrelationId { get; set; } = Guid.NewGuid().ToString("N");
    public string? CausationId { get; set; }
    public string PartitionKey { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public string EntityId { get; set; } = string.Empty;
    public TPayload Payload { get; set; } = default!;
}

public class EventSource
{
    public string System { get; set; } = string.Empty;
    public string Channel { get; set; } = string.Empty;
    public string ClientType { get; set; } = string.Empty;
}
