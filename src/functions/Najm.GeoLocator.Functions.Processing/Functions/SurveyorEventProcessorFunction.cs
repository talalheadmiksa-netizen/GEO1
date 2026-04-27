using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.EventHub;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using System.Text.Json;
using System.Text.Json.Serialization;
using Najm.GeoLocator.Shared.Data.Extensions;

namespace Najm.GeoLocator.Functions.Processing.Functions;

public class SurveyorEventProcessorFunction(
    ISurveyorCacheRepository surveyorCacheRepository,
    IEventPublisher eventPublisher,
    EventHubNames hubNames,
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
                var cacheSurveyorDto = await surveyorCacheRepository.GetSurveyorDetailsAsync(payload.SurveyorId, true);

                var surveyorDto = new SurveyorMapDto
                {
                    Id = payload.SurveyorId,
                    Name = !string.IsNullOrEmpty(payload.Name) ? payload.Name : payload.SurveyorId,
                    Status = (int)payload.NewStatus,
                    VehicleType = (int)payload.VehicleType,
                    AssignedCaseCount = cacheSurveyorDto?.AssignedCaseCount ?? 0,
                    Latitude = payload.Latitude,
                    Longitude = payload.Longitude,
                    CityId = payload.CityId,
                    ZoneId = payload.ZoneId,
                    SubzoneId = payload.SubzoneId
                };
                await surveyorCacheRepository.UpsertAsync(surveyorDto);

                var desc = $"Surveyor '{surveyorDto.Name}' created successfully";
                await PublishAuditEventAsync(EventTypes.SurveyorCreated, surveyorDto, desc);

                logger.LogInformation("Processed surveyor event for {SurveyorId}.", payload.SurveyorId);
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error processing surveyor events.");
        } 
    }


    private async Task PublishAuditEventAsync(string eventType, SurveyorMapDto surveyorDto, string description = "")
    {
        var auditEvent = new EventEnvelope<AuditTrailPayload>
        {
            EventType = eventType,
            PartitionKey = $"audit-surveyor-{surveyorDto.Id}",
            EntityType = nameof(SurveyorEntity),
            EntityId = surveyorDto.Id,
            Source = new() { System = "GeoLocator.Functions.Processing", Channel = "EventHub", ClientType = "AzureFunction" },
            Payload = new AuditTrailPayload
            {
                AuditType = eventType,
                EntityId = surveyorDto.Id,
                EntityType = nameof(SurveyorEntity),
                PerformedBy = nameof(SurveyorEventProcessorFunction),
                PerformedAtUtc = DateTime.UtcNow,
                Description = description,
                DataJson = JsonSerializer.Serialize(surveyorDto)
            }
        };
        await eventPublisher.PublishAsync(hubNames.AuditTrail, auditEvent);
    }

}
