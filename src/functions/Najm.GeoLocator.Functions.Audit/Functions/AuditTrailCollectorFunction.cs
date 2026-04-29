using System.Text.Json;
using Azure.Messaging.EventHubs;
using EFCore.BulkExtensions;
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
        [EventHubTrigger(
            "%EventHub:AuditTrailHubName%",
            ConsumerGroup = "cg-audit-processing",
            Connection = "EventHub:ConnectionString")]
        EventData[] events,
        CancellationToken cancellationToken)
    {
        try
        {
            var auditRecords = new List<AuditTrailEntity>();

            foreach (var eventData in events)
            {
                var envelope = JsonSerializer.Deserialize<EventEnvelope<AuditTrailPayload>>(
                    eventData.EventBody);

                if (envelope?.Payload is null)
                    continue;

                var payload = envelope.Payload;

                auditRecords.Add(new AuditTrailEntity
                {
                    AuditType = payload.AuditType,
                    EntityId = payload.EntityId,
                    EntityType = payload.EntityType,
                    PerformedBy = payload.PerformedBy,
                    PerformedAtUtc = payload.PerformedAtUtc,
                    Description = payload.Description,
                    DataJson = payload.DataJson
                });
            }

            if (auditRecords.Count == 0)
                return;

            var bulkConfig = new BulkConfig
            {
                UpdateByProperties =
                [
                    nameof(AuditTrailEntity.EntityId),
                    nameof(AuditTrailEntity.EntityType),
                    nameof(AuditTrailEntity.AuditType),
                    nameof(AuditTrailEntity.PerformedAtUtc)
                ]
            };

            await dbContext.BulkInsertOrUpdateAsync(
                auditRecords,
                bulkConfig,
                cancellationToken: cancellationToken);

            logger.LogInformation("Upserted {Count} audit records.", auditRecords.Count);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error during Audit Trail Hub aggregation.");
        }
    }
}