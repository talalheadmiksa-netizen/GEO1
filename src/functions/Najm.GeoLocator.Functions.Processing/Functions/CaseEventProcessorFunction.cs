using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using Najm.GeoLocator.Shared.Utilities.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Najm.GeoLocator.Functions.Processing.Functions;

public class CaseEventProcessorFunction(
    ICaseCacheRepository caseCacheRepository,
    ILogger<CaseEventProcessorFunction> logger)
{
    [Function(nameof(CaseEventProcessorFunction))]
    public async Task Run([EventHubTrigger("%EventHub:CaseEventHubName%", ConsumerGroup = "cg-case-event-processing", Connection = "EventHub:ConnectionString")] EventData[] events, CancellationToken cancellationToken)
    {
        try
        {
            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter() } };

            foreach (var eventData in events)
            {
                try
                {
                    using var json = JsonDocument.Parse(eventData.EventBody);
                    var eventType = json.RootElement.GetPropertyCI("eventType")?.GetString();

                    switch (eventType)
                    {
                        case EventTypes.CaseCreated:
                            var created = JsonSerializer.Deserialize<EventEnvelope<CaseEventPayload>>(eventData.EventBody, options);
                            if (created is not null)
                            {
                                await ProcessCreatedAsync(created.Payload, cancellationToken);
                            }
                            break;
                        case EventTypes.CaseAssigned:
                            var assigned = JsonSerializer.Deserialize<EventEnvelope<CaseAssignedPayload>>(eventData.EventBody, options);
                            if (assigned is not null)
                            {
                                await ProcessAssignedAsync(assigned.Payload, cancellationToken);
                            }
                            break;
                        case EventTypes.CaseReassigned:
                            var reassigned = JsonSerializer.Deserialize<EventEnvelope<CaseReassignedPayload>>(eventData.EventBody, options);
                            if (reassigned is not null)
                            {
                                await ProcessReassignedAsync(reassigned.Payload, cancellationToken);
                            }
                            break;
                        case EventTypes.CaseStatusChanged:
                            var changed = JsonSerializer.Deserialize<EventEnvelope<CaseStatusChangedPayload>>(eventData.EventBody, options);
                            if (changed is not null)
                            {
                                await ProcessStatusChangedAsync(changed.Payload, cancellationToken);
                            }
                            break;
                        case EventTypes.SurveyorArrivedAtCase:
                            var arrived = JsonSerializer.Deserialize<EventEnvelope<SurveyorArrivedAtCasePayload>>(eventData.EventBody, options);
                            if (arrived is not null)
                            {
                                await ProcessArrivedAsync(arrived.Payload, cancellationToken);
                            }
                            break;
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Error processing case events.");
                }

            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error processing case events.");
        }


        async Task ProcessCreatedAsync(CaseEventPayload payload, CancellationToken ct)
        {
            var cachedCaseDto = await caseCacheRepository.GetCaseDetailsAsync(payload.CaseId);

            await caseCacheRepository.UpsertAsync(new Shared.Contracts.Dtos.CaseMapDto
            {
                Id = payload.CaseId,
                CaseNumber = payload.CaseNumber,
                CaseType = (int)payload.CaseType,
                Status = payload.Status.HasValue ? (int)payload.Status.Value : (int)CaseStatus.Registered,
                Latitude = payload.Latitude,
                Longitude = payload.Longitude,
                RegistrationTimeUtc = payload.CreatedTimeUtc,
                CityId = payload.CityId,
                ZoneId = payload.ZoneId,
                SubzoneId = payload.SubzoneId,
                ArrivalTimeUtc = cachedCaseDto?.ArrivalTimeUtc,
                AssignedSurveyorId = cachedCaseDto?.AssignedSurveyorId ?? string.Empty,
                AssignedSurveyorName = cachedCaseDto?.AssignedSurveyorName ?? string.Empty,
                AssignmentTimeUtc = cachedCaseDto?.ArrivalTimeUtc,
                ClosedTimeUtc = cachedCaseDto?.ArrivalTimeUtc,
                DistanceFromSurveyorKm = cachedCaseDto?.DistanceFromSurveyorKm ?? 0,
                EtaMinutes = cachedCaseDto?.EtaMinutes ?? 0,
                Priority = cachedCaseDto?.Priority ?? 0
            });
        }

        async Task ProcessAssignedAsync(CaseAssignedPayload payload, CancellationToken ct)
        {
            var cachedCaseDto = await caseCacheRepository.GetCaseDetailsAsync(payload.CaseId);
            if (cachedCaseDto is null) return;

            cachedCaseDto.Status = (int)CaseStatus.Assigned;
            cachedCaseDto.AssignedSurveyorId = payload.AssignedSurveyorId!;
            cachedCaseDto.AssignmentTimeUtc = payload.AssignmentTimeUtc;
            await caseCacheRepository.UpsertAsync(cachedCaseDto);

        }

        async Task ProcessReassignedAsync(CaseReassignedPayload payload, CancellationToken ct)
        {
            var cachedCaseDto = await caseCacheRepository.GetCaseDetailsAsync(payload.CaseId);
            if (cachedCaseDto is null) return;
            cachedCaseDto.AssignedSurveyorId = payload.NewSurveyorId;
            cachedCaseDto.AssignmentTimeUtc = payload.ReassignedAtUtc;
            await caseCacheRepository.UpsertAsync(cachedCaseDto);
        }

        async Task ProcessStatusChangedAsync(CaseStatusChangedPayload payload, CancellationToken ct)
        {
            var cachedCaseDto = await caseCacheRepository.GetCaseDetailsAsync(payload.CaseId);
            if (cachedCaseDto is null) return;

            cachedCaseDto.Status = (int)payload.NewStatus;
            cachedCaseDto.AssignedSurveyorId = payload.AssignedSurveyorId!;
            cachedCaseDto.ArrivalTimeUtc = payload.ArrivalTimeUtc ?? cachedCaseDto.ArrivalTimeUtc;
            cachedCaseDto.ClosedTimeUtc = payload.ClosedTimeUtc ?? cachedCaseDto.ClosedTimeUtc;
            await caseCacheRepository.UpsertAsync(cachedCaseDto);
        }

        async Task ProcessArrivedAsync(SurveyorArrivedAtCasePayload payload, CancellationToken ct)
        {
            var cachedCaseDto = await caseCacheRepository.GetCaseDetailsAsync(payload.CaseId);
            if (cachedCaseDto is null) return;

            cachedCaseDto.Status = (int)CaseStatus.Arrived;
            cachedCaseDto.ArrivalTimeUtc = payload.ArrivalTimeUtc;
            await caseCacheRepository.UpsertAsync(cachedCaseDto);
        }
    }
}
