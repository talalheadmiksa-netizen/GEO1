using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.EventHub;

namespace Najm.GeoLocator.BusinessApi.Services;

/// <summary>
/// Command service for case actions initiated by the Angular UI.
/// The service persists to SQL first, then publishes the corresponding event only after the transaction succeeds.
/// </summary>
public class CaseCommandService(
    GeoLocatorDbContext dbContext,
    EventHubNames hubNames,
    IEventPublisher eventPublisher,
    ILogger<CaseCommandService> logger)
{
    public async Task<Result<object>> CreateCaseAsync(CreateCaseRequest request, CancellationToken cancellationToken)
    {
        var entity = new CaseEntity
        {
            Id = request.CaseNumber,
            CaseNumber = request.CaseNumber,
            CaseType = request.CaseType,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            CityId = request.CityId,
            ZoneId = request.ZoneId,
            SubzoneId = request.SubzoneId
        };

        dbContext.Cases.Add(entity);
        await dbContext.SaveChangesAsync(cancellationToken);

        var evt = new EventEnvelope<CaseCreatedPayload>
        {
            EventType = EventTypes.CaseCreated,
            PartitionKey = $"case-{entity.Id}",
            EntityType = "Case",
            EntityId = entity.Id,
            Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
            Payload = new CaseCreatedPayload
            {
                CaseId = entity.Id,
                CaseNumber = entity.CaseNumber,
                CaseType = entity.CaseType,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CreatedTimeUtc = entity.CreatedTimeUtc,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            }
        };

        await eventPublisher.PublishAsync(hubNames.CaseEvent, evt, cancellationToken);
        return Result<object>.Success(new { entity.Id, entity.CaseNumber });
    }

    public async Task<Result<object>> AssignCaseAsync(AssignCaseRequest request, CancellationToken cancellationToken)
    {
        var entity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == request.CaseId, cancellationToken);
        if (entity is null)
        {
            return Result<object>.Failure("CASE_NOT_FOUND", $"Case '{request.CaseId}' was not found.");
        }

        entity.AssignedSurveyorId = request.SurveyorId;
        entity.AssignmentTimeUtc = DateTime.UtcNow;
        entity.Status = Shared.Contracts.Enums.CaseStatus.Assigned;

        await dbContext.SaveChangesAsync(cancellationToken);

        var evt = new EventEnvelope<CaseAssignedPayload>
        {
            EventType = EventTypes.CaseAssigned,
            PartitionKey = $"case-{entity.Id}",
            EntityType = "Case",
            EntityId = entity.Id,
            Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
            Payload = new CaseAssignedPayload
            {
                CaseId = entity.Id,
                CaseNumber = entity.CaseNumber,
                AssignedSurveyorId = request.SurveyorId,
                AssignmentTimeUtc = entity.AssignmentTimeUtc!.Value,
                CreatedTimeUtc = entity.CreatedTimeUtc,
                CaseType = entity.CaseType,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            }
        };

        await eventPublisher.PublishAsync(hubNames.CaseEvent, evt, cancellationToken);
        return Result<object>.Success(new { entity.Id, request.SurveyorId });
    }

    public async Task<Result<object>> ReassignCaseAsync(ReassignCaseRequest request, CancellationToken cancellationToken)
    {
        var entity = await dbContext.Cases.FirstOrDefaultAsync(x => x.Id == request.CaseId, cancellationToken);
        if (entity is null)
        {
            return Result<object>.Failure("CASE_NOT_FOUND", $"Case '{request.CaseId}' was not found.");
        }

        var previousSurveyorId = entity.AssignedSurveyorId;
        entity.AssignedSurveyorId = request.NewSurveyorId;
        entity.AssignmentTimeUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);

        var reassignEvent = new EventEnvelope<CaseReassignedPayload>
        {
            EventType = EventTypes.CaseReassigned,
            PartitionKey = $"case-{entity.Id}",
            EntityType = "Case",
            EntityId = entity.Id,
            Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
            Payload = new CaseReassignedPayload
            {
                CaseId = entity.Id,
                CaseNumber = entity.CaseNumber,
                PreviousSurveyorId = previousSurveyorId ?? string.Empty,
                NewSurveyorId = request.NewSurveyorId,
                ReassignedAtUtc = DateTime.UtcNow,
                ReasonCode = request.ReasonCode,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId
            }
        };

        var auditEvent = new EventEnvelope<AuditTrailPayload>
        {
            EventType = EventTypes.CaseReassignmentAudited,
            PartitionKey = $"audit-case-{entity.Id}",
            EntityType = "Audit",
            EntityId = entity.Id,
            Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
            Payload = new AuditTrailPayload
            {
                AuditType = "CaseReassignment",
                EntityId = entity.Id,
                EntityType = "Case",
                PerformedBy = "POC-Dispatcher",
                PerformedAtUtc = DateTime.UtcNow,
                Description = $"Case '{entity.CaseNumber}' reassigned from '{previousSurveyorId}' to '{request.NewSurveyorId}'.",
                Data = new() { ["previousSurveyorId"] = previousSurveyorId, ["newSurveyorId"] = request.NewSurveyorId, ["reasonCode"] = request.ReasonCode }
            }
        };

        await eventPublisher.PublishAsync(hubNames.CaseEvent, reassignEvent, cancellationToken);
        await eventPublisher.PublishAsync(hubNames.AuditTrail, auditEvent, cancellationToken);

        return Result<object>.Success(new { entity.Id, request.NewSurveyorId });
    }
}
