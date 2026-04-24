using Azure.Messaging.EventHubs;
using Microsoft.Azure.Functions.Worker;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Redis.Repositories;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Najm.GeoLocator.Functions.Processing.Functions;

public class SurveyorEventProcessorFunction(
    GeoLocatorDbContext dbContext,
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

                var surveyor = await dbContext.Surveyors.FirstOrDefaultAsync(x => x.Id == payload.SurveyorId, cancellationToken);
                if (surveyor is null)
                {
                    surveyor = new Shared.Data.Entities.SurveyorEntity
                    {
                        Id = payload.SurveyorId,
                        Name = payload.SurveyorId,
                        VehicleType = payload.VehicleType,
                        Longitude = payload.Longitude,
                        Latitude = payload.Latitude
                    };
                    dbContext.Surveyors.Add(surveyor);
                }

                surveyor.Status = payload.NewStatus;
                surveyor.VehicleType = payload.VehicleType;
                surveyor.CityId = payload.CityId;
                surveyor.ZoneId = payload.ZoneId;
                surveyor.SubzoneId = payload.SubzoneId;

                await dbContext.SaveChangesAsync(cancellationToken);

                await surveyorCacheRepository.UpsertAsync(new SurveyorMapDto
                {
                    Id = surveyor.Id,
                    Name = surveyor.Name,
                    Status = (int)surveyor.Status,
                    VehicleType = (int)surveyor.VehicleType,
                    AssignedCaseCount = payload.AssignedCaseCount,
                    Latitude = surveyor.Latitude,
                    Longitude = surveyor.Longitude,
                    CityId = surveyor.CityId,
                    ZoneId = surveyor.ZoneId,
                    SubzoneId = surveyor.SubzoneId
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
