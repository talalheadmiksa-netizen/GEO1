using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Core.Constants;
using Najm.GeoLocator.Shared.SignalR;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Najm.GeoLocator.Functions.Notification.Functions;

public class SurveyorEventNotificationFunction(
    ISignalRNotifier notifier,
    ILogger<SurveyorEventNotificationFunction> logger)
{
    [Function(nameof(SurveyorEventNotificationFunction))]
    public async Task Run(
        [EventHubTrigger("%EventHub:SurveyorEventHubName%", ConsumerGroup = "cg-surveyor-event-notification", Connection = "EventHub:ConnectionString")] EventData[] events,
        CancellationToken cancellationToken)
    {
        try
        {
            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter(allowIntegerValues: true) } };

            foreach (var eventData in events)
            {
                var envelope = JsonSerializer.Deserialize<EventEnvelope<SurveyorStatusChangedPayload>>(eventData.EventBody, options);
                if (envelope is null) continue;
                await notifier.BroadcastToMapAsync(envelope.Payload, SignalRMessageType.SurveyorEvent, cancellationToken);
                logger.LogInformation("Broadcast surveyor status change for {SurveyorId}.", envelope.Payload.SurveyorId);
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "An error occurred while processing surveyor events.");
        }
    }
}
