using System.Text.Json;
using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.SignalR;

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
            foreach (var eventData in events)
            {
                using var json = JsonDocument.Parse(eventData.EventBody);
                var payload = json.RootElement.GetProperty("payload").Clone();
                await notifier.BroadcastToMapAsync(payload, cancellationToken);
                logger.LogInformation("Broadcast case event notification.");
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error during case event notification.");
        }
       
    }
}
