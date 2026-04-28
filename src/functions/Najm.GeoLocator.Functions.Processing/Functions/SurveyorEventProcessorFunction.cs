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
                    Latitude = payload.Latitude > 0 ? payload.Latitude : (cacheSurveyorDto?.Latitude ?? 0),
                    Longitude = payload.Longitude > 0 ? payload.Longitude : (cacheSurveyorDto?.Longitude ?? 0),
                    CityId = payload.CityId > 0 ? payload.CityId : (cacheSurveyorDto?.CityId ?? 0),
                    ZoneId = payload.ZoneId > 0 ? payload.ZoneId : (cacheSurveyorDto?.ZoneId ?? 0),
                    SubzoneId = payload.SubzoneId > 0 ? payload.SubzoneId : (cacheSurveyorDto?.SubzoneId ?? 0)
                };
                await surveyorCacheRepository.UpsertAsync(surveyorDto);

                var desc = GetEventDescription(envelope.EventType, surveyorDto, payload);
                await PublishAuditEventAsync(envelope.EventType, surveyorDto, desc);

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

    private static string GetEventDescription(  string eventType, SurveyorMapDto surveyorDto, SurveyorStatusChangedPayload payload)
    {
        var surveyorName = !string.IsNullOrEmpty(surveyorDto.Name) ? surveyorDto.Name : surveyorDto.Id; 
        return eventType switch
        {
            EventTypes.SurveyorCreated =>
                $"Surveyor '{surveyorName}' was created successfully",

            EventTypes.SurveyorUpdated =>
                $"Surveyor '{surveyorName}' was updated successfully",

            EventTypes.SurveyorStatusChanged =>
                $"Surveyor '{surveyorName}' status was changed",

            EventTypes.SurveyorCaseAssigned =>
                $"Case '{payload?.NewCaseNumber}' was assigned to surveyor '{surveyorName}'",

            EventTypes.SurveyorCaseUnassigned =>
                $"Case '{payload?.NewCaseNumber}' was unassigned from surveyor '{surveyorName}'",

            _ => $"Unknown event '{eventType}' for surveyor '{surveyorName}'"
        };
    }
}
