using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Najm.GeoLocator.Functions.Processing.Functions;

public class SurveyorEventProcessorFunction(
    ISurveyorCacheRepository surveyorCacheRepository,
    ILogger<SurveyorEventProcessorFunction> logger)
{
    [Function(nameof(SurveyorEventProcessorFunction))]
    public async Task Run(
        [EventHubTrigger("%EventHub:SurveyorEventHubName%", ConsumerGroup = "cg-surveyor-event-processing", Connection = "EventHub:ConnectionString")] EventData[] events,
        CancellationToken cancellationToken)
    {
        try
        {
            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter() } };
            foreach (var eventData in events)
            {
                var envelope = JsonSerializer.Deserialize<EventEnvelope<SurveyorStatusChangedPayload>>(eventData.EventBody, options);
                if (envelope is null) continue;

                var payload = envelope.Payload;
                var surveyor = await surveyorCacheRepository.GetSurveyorDetailsAsync(payload.SurveyorId, true); 

                await surveyorCacheRepository.UpsertAsync(new SurveyorMapDto
                {
                    Id = payload.SurveyorId,
                    Name = !string.IsNullOrEmpty(payload.Name) ? payload.Name : payload.SurveyorId,
                    Status = (int)payload.NewStatus,
                    VehicleType = (int)payload.VehicleType,
                    AssignedCaseCount = surveyor?.AssignedCaseCount ?? 0,
                    Latitude = payload.Latitude,
                    Longitude = payload.Longitude,
                    CityId = payload.CityId,
                    ZoneId = payload.ZoneId,
                    SubzoneId = payload.SubzoneId
                });

                logger.LogInformation("Processed surveyor event for {SurveyorId}.", payload.SurveyorId);
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error processing surveyor events.");
        }

    }
}
