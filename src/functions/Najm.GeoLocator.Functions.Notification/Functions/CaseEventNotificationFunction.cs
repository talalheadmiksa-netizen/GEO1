using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Core.Constants;
using Najm.GeoLocator.Shared.SignalR;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Najm.GeoLocator.Functions.Notification.Functions;

public class CaseEventNotificationFunction(
    ISignalRNotifier notifier,
    ILogger<CaseEventNotificationFunction> logger)
{
    [Function(nameof(CaseEventNotificationFunction))]
    public async Task Run(
        [EventHubTrigger("%EventHub:CaseEventHubName%", ConsumerGroup = "cg-case-event-notification", Connection = "EventHub:ConnectionString")] EventData[] events,
        CancellationToken cancellationToken)
    {
        try
        {
            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter(allowIntegerValues: true) } };

            foreach (var eventData in events)
            {
                var envelope = JsonSerializer.Deserialize<EventEnvelope<CaseCreatedPayload>>(eventData.EventBody, options);
                if (envelope is null) continue;
                if (envelope.Payload.Status != null)
                    await notifier.BroadcastToMapAsync(envelope.Payload, SignalRMessageType.CaseEvent, cancellationToken);
                logger.LogInformation("Broadcast case event notification.");
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error during case event notification.");
        }

    }
}
