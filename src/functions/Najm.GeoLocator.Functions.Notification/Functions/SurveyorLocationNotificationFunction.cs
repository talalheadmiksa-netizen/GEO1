using System.Text.Json;
using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.SignalR;

namespace Najm.GeoLocator.Functions.Notification.Functions;

public class SurveyorLocationNotificationFunction(
    ISignalRNotifier notifier,
    ILogger<SurveyorLocationNotificationFunction> logger)
{
    [Function(nameof(SurveyorLocationNotificationFunction))]
    public async Task Run(
        [EventHubTrigger("%EventHub:SurveyorLocationHubName%", ConsumerGroup = "cg-surveyor-location-notification", Connection = "EventHub:ConnectionString")] EventData[] events,
        CancellationToken cancellationToken)
    {
        try
        {
            foreach (var eventData in events)
            {
                var envelope = JsonSerializer.Deserialize<EventEnvelope<SurveyorLocationUpdatedPayload>>(eventData.EventBody);
                if (envelope is null) continue;
                await notifier.BroadcastToMapAsync(envelope.Payload, cancellationToken);
                logger.LogInformation("Broadcast surveyor location update for {SurveyorId}.", envelope.Payload.SurveyorId);
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error processing surveyor location update events.");
        }
    }
}
