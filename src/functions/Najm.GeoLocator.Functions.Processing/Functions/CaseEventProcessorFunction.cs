using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Redis.Repositories;
using Najm.GeoLocator.Shared.Utilities.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Najm.GeoLocator.Functions.Processing.Functions;

public class CaseEventProcessorFunction(
    GeoLocatorDbContext dbContext,
    CaseCacheRepository caseCacheRepository,
    ILogger<CaseEventProcessorFunction> logger)
{
    [Function(nameof(CaseEventProcessorFunction))]
    public async Task Run(
        [EventHubTrigger("%EventHub:CaseEventHubName%", ConsumerGroup = "cg-case-event-processing", Connection = "EventHub:ConnectionString")] EventData[] events,
        CancellationToken cancellationToken)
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
                catch(Exception ex)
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
            var entity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == payload.CaseId, ct);
            if (entity is null)
            {
                entity = new CaseEntity
                {
                    Id = payload.CaseId,
                    CaseNumber = payload.CaseNumber,
                    CaseType = payload.CaseType,
                    Status = payload.Status.HasValue ? payload.Status.Value : CaseStatus.Registered,
                    Latitude = payload.Latitude,
                    Longitude = payload.Longitude,
                    CreatedTimeUtc = payload.CreatedTimeUtc,
                    CityId = payload.CityId,
                    ZoneId = payload.ZoneId,
                    SubzoneId = payload.SubzoneId
                };
                dbContext.Cases.Add(entity);
                await dbContext.SaveChangesAsync(ct);
            }

            await caseCacheRepository.UpsertAsync(new CaseMapDto
            {
                Id = entity.Id,
                CaseNumber = entity.CaseNumber,
                CaseType = (int)entity.CaseType,
                Status = (int)entity.Status,
                RegistrationTimeUtc = entity.CreatedTimeUtc,
                AssignedSurveyorId = entity.AssignedSurveyorId!,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            });
        }

        async Task ProcessAssignedAsync(CaseAssignedPayload payload, CancellationToken ct)
        {
            var entity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == payload.CaseId, ct);
            if (entity is null) return;

            int previousStatus = (int)entity.Status;

            entity.Status = CaseStatus.Assigned;
            entity.AssignedSurveyorId = payload.AssignedSurveyorId;
            entity.AssignmentTimeUtc = payload.AssignmentTimeUtc;
            await dbContext.SaveChangesAsync(ct);
            await caseCacheRepository.UpsertAsync(new CaseMapDto
            {
                Id = entity.Id,
                CaseNumber = entity.CaseNumber,
                CaseType = (int)entity.CaseType,
                Status = (int)entity.Status,
                AssignedSurveyorId = entity.AssignedSurveyorId,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            }, previousStatus);
        }

        async Task ProcessReassignedAsync(CaseReassignedPayload payload, CancellationToken ct)
        {
            var entity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == payload.CaseId, ct);
            if (entity is null) return;

            int previousStatus = (int)entity.Status;
            string previousSurveyorId = entity.AssignedSurveyorId!;
            entity.AssignedSurveyorId = payload.NewSurveyorId;
            entity.AssignmentTimeUtc = payload.ReassignedAtUtc;
            await dbContext.SaveChangesAsync(ct);
            await caseCacheRepository.UpsertAsync(new CaseMapDto
            {
                Id = entity.Id,
                CaseNumber = entity.CaseNumber,
                CaseType = (int)entity.CaseType,
                Status = (int)entity.Status,
                AssignedSurveyorId = entity.AssignedSurveyorId,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            }, previousStatus, previousSurveyorId);
        }

        async Task ProcessStatusChangedAsync(CaseStatusChangedPayload payload, CancellationToken ct)
        {
            var entity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == payload.CaseId, ct);
            if (entity is null) return;

            int previousStatus = (int)entity.Status;

            entity.Status = payload.NewStatus;
            entity.AssignedSurveyorId = payload.AssignedSurveyorId;
            entity.ArrivalTimeUtc = payload.ArrivalTimeUtc ?? entity.ArrivalTimeUtc;
            entity.ClosedTimeUtc = payload.ClosedTimeUtc ?? entity.ClosedTimeUtc;
            await dbContext.SaveChangesAsync(ct);
            await caseCacheRepository.UpsertAsync(new CaseMapDto
            {
                Id = entity.Id,
                CaseNumber = entity.CaseNumber,
                CaseType = (int)entity.CaseType,
                Status = (int)entity.Status,
                AssignedSurveyorId = entity.AssignedSurveyorId!,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            }, previousStatus);
        }

        async Task ProcessArrivedAsync(SurveyorArrivedAtCasePayload payload, CancellationToken ct)
        {
            var entity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == payload.CaseId, ct);
            if (entity is null) return;

            int previousStatus = (int)entity.Status; 

            entity.Status = CaseStatus.Arrived;
            entity.ArrivalTimeUtc = payload.ArrivalTimeUtc;
            await dbContext.SaveChangesAsync(ct);
            await caseCacheRepository.UpsertAsync(new CaseMapDto
            {
                Id = entity.Id,
                CaseNumber = entity.CaseNumber,
                CaseType = (int)entity.CaseType,
                Status = (int)entity.Status,
                AssignedSurveyorId = entity.AssignedSurveyorId,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            }, previousStatus);
        }
    }
}
