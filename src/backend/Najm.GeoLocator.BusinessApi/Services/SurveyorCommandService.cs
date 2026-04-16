using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.EventHub;

namespace Najm.GeoLocator.BusinessApi.Services;

public class SurveyorCommandService(
    GeoLocatorDbContext dbContext,
    EventHubNames hubNames,
    IEventPublisher eventPublisher)
{
    public async Task<Result<object>> CreateSurveyorAsync(CreateSurveyorRequest request, CancellationToken cancellationToken)
    {
        var entity = new SurveyorEntity
        {
            Id = request.SurveyorId,
            Name = request.Name,
            Status = request.Status,
            VehicleType = request.VehicleType,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            CityId = request.CityId,
            ZoneId = request.ZoneId,
            SubzoneId = request.SubzoneId,
            LastLocationUpdateUtc = DateTime.UtcNow
        };

        dbContext.Surveyors.Add(entity);
        await dbContext.SaveChangesAsync(cancellationToken);

        var evt = new EventEnvelope<SurveyorStatusChangedPayload>
        {
            EventType = EventTypes.SurveyorCreated,
            PartitionKey = $"surveyor-{entity.Id}",
            EntityType = "Surveyor",
            EntityId = entity.Id,
            Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
            Payload = new SurveyorStatusChangedPayload
            {
                SurveyorId = entity.Id,
                PreviousStatus = request.Status,
                NewStatus = request.Status,
                VehicleType = request.VehicleType,
                CityId = request.CityId,
                ZoneId = request.ZoneId,
                SubzoneId = request.SubzoneId
            }
        };

        await eventPublisher.PublishAsync(hubNames.SurveyorEvent, evt, cancellationToken);
        return Result<object>.Success(new { entity.Id, entity.Name });
    }
}
