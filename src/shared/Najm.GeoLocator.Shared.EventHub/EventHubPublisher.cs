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
        try
        {
            var correlationId = message?.GetType().GetProperty("CorrelationId")?.GetValue(message)?.ToString() ?? Guid.NewGuid().ToString("N");
            using var scope = logger.BeginCorrelationScope(correlationId);
            var messagePayload = message?.GetType().GetProperty("payload")?.GetValue(message);
            // determine partition key for specific hubs
            string? partitionKey = correlationId;
            using var jsonDoc = JsonDocument.Parse(JsonSerializer.Serialize(message));
            var root = jsonDoc.RootElement;

            if (hubName == _options.SurveyorEventHubName || hubName == _options.SurveyorLocationHubName)
            {
                if (root.TryGetProperty("payload", out var payload) &&
                    payload.TryGetProperty("surveyorId", out var surveyorId))
                {
                    partitionKey = surveyorId.GetString();
                }
            }
            else if (hubName == _options.CaseEventHubName)
            {
                if (root.TryGetProperty("payload", out var payload) &&
                    payload.TryGetProperty("caseId", out var caseId))
                {
                    partitionKey = caseId.GetString();
                }
            }

            await using var producer = new EventHubProducerClient(_options.ConnectionString, hubName);

            using var batch = !string.IsNullOrEmpty(partitionKey)
                ? await producer.CreateBatchAsync(new CreateBatchOptions { PartitionKey = partitionKey }, cancellationToken)
                : await producer.CreateBatchAsync(cancellationToken);

            var payloadMessage = JsonSerializer.Serialize(message);
            if (!batch.TryAdd(new EventData(Encoding.UTF8.GetBytes(payloadMessage))))
            {
                throw new InvalidOperationException($"Failed to add message to Event Hub batch '{hubName}'.");
            }

            if (!string.IsNullOrEmpty(partitionKey))
                logger.LogInformation("Publishing event to hub {HubName} with partition key {PartitionKey}.", hubName, partitionKey);
            else
                logger.LogInformation("Publishing event to hub {HubName}.", hubName);

            await producer.SendAsync(batch, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "EventHubPublisher error while publishing event to hub {HubName}.", hubName);  
        }

    }
}
