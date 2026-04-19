using System.Text;
using System.Text.Json;
using Azure.Messaging.EventHubs;
using Azure.Messaging.EventHubs.Producer;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Najm.GeoLocator.Shared.Configuration.Options;
using Najm.GeoLocator.Shared.Logging.Extensions;

namespace Najm.GeoLocator.Shared.EventHub;

/// <summary>
/// Shared Event Hub publisher wrapper. One place for serialization, logging, and producer creation keeps all applications consistent.
/// </summary>
public class EventHubPublisher(
    IOptions<EventHubOptions> options,
    ILogger<EventHubPublisher> logger) : IEventPublisher
{
    private readonly EventHubOptions _options = options.Value;

    public async Task PublishAsync<T>(string hubName, T message, CancellationToken cancellationToken = default)
    {
        Thread.Sleep(2000);
        var correlationId = message?.GetType().GetProperty("CorrelationId")?.GetValue(message)?.ToString() ?? Guid.NewGuid().ToString("N");
        using var scope = logger.BeginCorrelationScope(correlationId);

        await using var producer = new EventHubProducerClient(_options.ConnectionString, hubName);
        using var batch = await producer.CreateBatchAsync(cancellationToken);
        var payload = JsonSerializer.Serialize(message);
        if (!batch.TryAdd(new EventData(Encoding.UTF8.GetBytes(payload))))
        {
            throw new InvalidOperationException($"Failed to add message to Event Hub batch '{hubName}'.");
        }

        logger.LogInformation("Publishing event to hub {HubName}.", hubName);
        await producer.SendAsync(batch, cancellationToken);
    }
}
