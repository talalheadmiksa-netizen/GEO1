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
using Najm.GeoLocator.Shared.Domain.Services;
using Najm.GeoLocator.Shared.EventHub;
using Najm.GeoLocator.Shared.Redis.Repositories;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Najm.GeoLocator.Functions.Processing.Functions;

/// <summary>
/// Core processing function for location events:
/// 1. Persist latest location in SQL
/// 2. Update surveyor projection in Redis
/// 3. Detect arrival and raise derived event when needed
/// </summary>
public class SurveyorLocationProcessorFunction(
    GeoLocatorDbContext dbContext,
    ISurveyorCacheRepository surveyorCacheRepository,
    EventHubNames hubNames,
    IEventPublisher eventPublisher,
    SurveyorArrivalDetector arrivalDetector,
    ILogger<SurveyorLocationProcessorFunction> logger)
{
    //[Function(nameof(SurveyorLocationProcessorFunction))]
    //public async Task Run(
    //    [EventHubTrigger("%EventHub:SurveyorLocationHubName%", ConsumerGroup = "cg-surveyor-location-processing", Connection = "EventHub:ConnectionString")] EventData[] events,
    //    CancellationToken cancellationToken)
    //{
    //    try
    //    {
    //        var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, Converters = { new JsonStringEnumConverter() } };
    //        foreach (var eventData in events)
    //        {
    //            var envelope = JsonSerializer.Deserialize<EventEnvelope<SurveyorLocationUpdatedPayload>>(eventData.EventBody, options);
    //            if (envelope is null)
    //            {
    //                continue;
    //            }

    //            var payload = envelope.Payload;

    //            var surveyor = await dbContext.Surveyors.FirstOrDefaultAsync(x => x.Id == payload.SurveyorId, cancellationToken);
    //            if (surveyor is null)
    //            {
    //                surveyor = new Shared.Data.Entities.SurveyorEntity
    //                {
    //                    Id = payload.SurveyorId,
    //                    Name = payload.SurveyorId,
    //                    VehicleType = payload.VehicleType
    //                };
    //                dbContext.Surveyors.Add(surveyor);
    //            }

    //            surveyor.Status = payload.Status;
    //            surveyor.VehicleType = payload.VehicleType;
    //            surveyor.Latitude = payload.Latitude;
    //            surveyor.Longitude = payload.Longitude;
    //            surveyor.LastLocationUpdateUtc = payload.LocationTimestampUtc;
    //            surveyor.CityId = payload.CityId;
    //            surveyor.ZoneId = payload.ZoneId;
    //            surveyor.SubzoneId = payload.SubzoneId;

    //            await dbContext.SaveChangesAsync(cancellationToken);

    //            await surveyorCacheRepository.UpsertAsync(new SurveyorMapDto
    //            {
    //                Id = surveyor.Id,
    //                Name = surveyor.Name,
    //                Status = (int)surveyor.Status,
    //                VehicleType = (int)surveyor.VehicleType,
    //                AssignedCaseCount = payload.AssignedCaseCount,
    //                Latitude = payload.Latitude,
    //                Longitude = payload.Longitude,
    //                CityId = payload.CityId,
    //                ZoneId = payload.ZoneId,
    //                SubzoneId = payload.SubzoneId
    //            });

    //            if (!string.IsNullOrWhiteSpace(payload.CurrentCaseId))
    //            {
    //                var caseEntity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == payload.CurrentCaseId, cancellationToken);
    //                if (caseEntity is not null && arrivalDetector.HasArrived(payload.Latitude, payload.Longitude, caseEntity.Latitude, caseEntity.Longitude))
    //                {
    //                    var derivedEvent = new EventEnvelope<SurveyorArrivedAtCasePayload>
    //                    {
    //                        EventType = EventTypes.SurveyorArrivedAtCase,
    //                        PartitionKey = $"case-{caseEntity.Id}",
    //                        EntityType = "Case",
    //                        EntityId = caseEntity.Id,
    //                        Source = new() { System = "GeoLocator.ProcessingLayer", Channel = "Function", ClientType = "DerivedEvent" },
    //                        CorrelationId = envelope.CorrelationId,
    //                        CausationId = envelope.EventId,
    //                        Payload = new SurveyorArrivedAtCasePayload
    //                        {
    //                            CaseId = caseEntity.Id,
    //                            CaseNumber = caseEntity.CaseNumber,
    //                            SurveyorId = payload.SurveyorId,
    //                            ArrivalTimeUtc = payload.LocationTimestampUtc,
    //                            Latitude = caseEntity.Latitude,
    //                            Longitude = caseEntity.Longitude
    //                        }
    //                    };

    //                    await eventPublisher.PublishAsync(hubNames.CaseEvent, derivedEvent, cancellationToken);
    //                }
    //            }

    //            logger.LogInformation("Processed location event for surveyor {SurveyorId}.", payload.SurveyorId);
    //        }
    //    }
    //    catch (Exception ex)
    //    {
    //        logger.LogError(ex, "Error processing surveyor location events.");
    //    }

    //}



    [Function(nameof(SurveyorLocationProcessorFunction))]
    public async Task Run(
    [EventHubTrigger("%EventHub:SurveyorLocationHubName%", ConsumerGroup = "cg-surveyor-location-processing", Connection = "EventHub:ConnectionString")]
    EventData[] events,
    CancellationToken cancellationToken)
    {
        try
        {
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true,
                Converters = { new JsonStringEnumConverter() }
            };

            // ✅ Step 1: Deserialize + deduplicate (latest per SurveyorId)
            var envelopes = events
                .Select(e => JsonSerializer.Deserialize<EventEnvelope<SurveyorLocationUpdatedPayload>>(e.EventBody, options))
                .Where(e => e != null)
                .Select(e => e!)
                .GroupBy(e => e.Payload.SurveyorId)
                .Select(g => g
                    .OrderByDescending(x => x.Payload.LocationTimestampUtc)
                    .First())
                .ToList();

            // ✅ Step 2: Process each unique surveyor
            foreach (var envelope in envelopes)
            {
                var payload = envelope.Payload;

                // 🔑 Check tracked entities FIRST
                var surveyor = dbContext.Surveyors.Local
                    .FirstOrDefault(x => x.Id == payload.SurveyorId);

                if (surveyor is null)
                {
                    surveyor = await dbContext.Surveyors
                        .FirstOrDefaultAsync(x => x.Id == payload.SurveyorId, cancellationToken);
                }

                // ➕ Create if not exists
                if (surveyor is null)
                {
                    surveyor = new SurveyorEntity
                    {
                        Id = payload.SurveyorId,
                        Name = payload.SurveyorId,
                        VehicleType = payload.VehicleType
                    };

                    dbContext.Surveyors.Add(surveyor);
                }

                // ✏️ Update fields
                surveyor.Status = payload.Status;
                surveyor.VehicleType = payload.VehicleType;
                surveyor.Latitude = payload.Latitude;
                surveyor.Longitude = payload.Longitude;
                surveyor.LastLocationUpdateUtc = payload.LocationTimestampUtc;
                surveyor.CityId = payload.CityId;
                surveyor.ZoneId = payload.ZoneId;
                surveyor.SubzoneId = payload.SubzoneId;
            }

            // ✅ Step 3: Save ONCE
            await dbContext.SaveChangesAsync(cancellationToken);

            // ✅ Step 4: Post-processing (cache + derived events)
            foreach (var envelope in envelopes)
            {
                var payload = envelope.Payload;

                var surveyor = dbContext.Surveyors.Local
                    .First(x => x.Id == payload.SurveyorId);

                await surveyorCacheRepository.UpsertAsync(new SurveyorMapDto
                {
                    Id = surveyor.Id,
                    Name = surveyor.Name,
                    Status = (int)surveyor.Status,
                    VehicleType = (int)surveyor.VehicleType,
                    AssignedCaseCount = payload.AssignedCaseCount,
                    Latitude = payload.Latitude,
                    Longitude = payload.Longitude,
                    CityId = payload.CityId,
                    ZoneId = payload.ZoneId,
                    SubzoneId = payload.SubzoneId
                });

                if (!string.IsNullOrWhiteSpace(payload.CurrentCaseId))
                {
                    var caseEntity = await dbContext.Cases
                        .FirstOrDefaultAsync(x => x.Id == payload.CurrentCaseId, cancellationToken);

                    if (caseEntity is not null &&
                        arrivalDetector.HasArrived(
                            payload.Latitude, payload.Longitude,
                            caseEntity.Latitude, caseEntity.Longitude))
                    {
                        var derivedEvent = new EventEnvelope<SurveyorArrivedAtCasePayload>
                        {
                            EventType = EventTypes.SurveyorArrivedAtCase,
                            PartitionKey = $"case-{caseEntity.Id}",
                            EntityType = "Case",
                            EntityId = caseEntity.Id,
                            Source = new()
                            {
                                System = "GeoLocator.ProcessingLayer",
                                Channel = "Function",
                                ClientType = "DerivedEvent"
                            },
                            CorrelationId = envelope.CorrelationId,
                            CausationId = envelope.EventId,
                            Payload = new SurveyorArrivedAtCasePayload
                            {
                                CaseId = caseEntity.Id,
                                CaseNumber = caseEntity.CaseNumber,
                                SurveyorId = payload.SurveyorId,
                                ArrivalTimeUtc = payload.LocationTimestampUtc,
                                Latitude = caseEntity.Latitude,
                                Longitude = caseEntity.Longitude
                            }
                        };

                        await eventPublisher.PublishAsync(
                            hubNames.CaseEvent,
                            derivedEvent,
                            cancellationToken);
                    }
                }

                logger.LogInformation(
                    "Processed location event for surveyor {SurveyorId}.",
                    payload.SurveyorId);
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error processing surveyor location events.");
        }
    }
}
