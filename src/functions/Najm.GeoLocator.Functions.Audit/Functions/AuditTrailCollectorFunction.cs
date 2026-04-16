using System.Text.Json;
using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;

namespace Najm.GeoLocator.Functions.Audit.Functions;

public class AuditTrailCollectorFunction(
    GeoLocatorDbContext dbContext,
    ILogger<AuditTrailCollectorFunction> logger)
{
    [Function(nameof(AuditTrailCollectorFunction))]
    public async Task Run(
        [EventHubTrigger("%EventHub:AuditTrailHubName%", ConsumerGroup = "cg-audit-processing", Connection = "EventHub:ConnectionString")] EventData[] events,
        CancellationToken cancellationToken)
    {
        try
        {
            foreach (var eventData in events)
            {
                var envelope = JsonSerializer.Deserialize<EventEnvelope<AuditTrailPayload>>(eventData.EventBody);
                if (envelope is null) continue;

                dbContext.AuditTrail.Add(new AuditTrailEntity
                {
                    AuditType = envelope.Payload.AuditType,
                    EntityId = envelope.Payload.EntityId,
                    EntityType = envelope.Payload.EntityType,
                    PerformedBy = envelope.Payload.PerformedBy,
                    PerformedAtUtc = envelope.Payload.PerformedAtUtc,
                    Description = envelope.Payload.Description,
                    DataJson = JsonSerializer.Serialize(envelope.Payload.Data)
                });
            }

            await dbContext.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Saved {Count} audit records.", events.Length);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error during Audit Trail Hub  aggregation.");
        }
    }
}
