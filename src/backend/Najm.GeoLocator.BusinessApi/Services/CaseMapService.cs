using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.BusinessApi.Interfaces;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Events.Payloads;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.EventHub;
using Najm.GeoLocator.Shared.Redis;
using Najm.GeoLocator.Shared.Redis.Repositories;

namespace Najm.GeoLocator.BusinessApi.Services
{
    public class CaseMapService(
                    GeoLocatorDbContext dbContext,
                    CaseCacheRepository caseCacheRepository,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<CaseMapService> logger) : ICaseMapService
    {
        public async Task<List<CaseMapDto>> GetCasesAsync(CaseFilterRequest filter)
        { 
            var query = ApplyCaseFilters(dbContext.Cases.AsNoTracking(), filter);

            return await query.Select(c => new CaseMapDto
            {
                Id = c.Id,
                CaseNumber = c.CaseNumber,
                CaseType = (int)c.CaseType,
                Status = (int)c.Status,
                Latitude = c.Latitude,
                Longitude = c.Longitude,
                CityId = c.CityId,
                CityNameAr = c.City.ArabicName,
                CityNameEn = c.City.EnglishName,
                ZoneId = c.ZoneId,
                ZoneNameAr = c.Zone.ArabicName,
                ZoneNameEn = c.Zone.EnglishName,
                SubzoneId = c.SubzoneId,
                SubZoneNameAr = c.Subzone.ArabicName,
                SubZoneNameEn = c.Subzone.EnglishName,
                RegistrationTimeUtc = c.CreatedTimeUtc,
                AssignedSurveyorId = c.AssignedSurveyorId ?? "",
                EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
            })
            .OrderByDescending(c=>c.CaseType)
            .ToListAsync();
        }

        public async Task<PagedResult<CaseMapDto>> GetCasesPaginationAsync(CaseFilterRequest filter)
        {
            int pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
            int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;

            //var pagedCachedCases = await caseCacheRepository.GetCasesAsync(filter);

            //if (pagedCachedCases != null && pagedCachedCases.TotalCount != 0)
            //    return pagedCachedCases;

            var query = ApplyCaseFilters(dbContext.Cases.AsNoTracking(), filter);

            var totalCount = await query.CountAsync();
            // 🔹 Apply pagination
            if (filter.PageNumber > 0 && filter.PageSize > 0)
            {
                int skip = (pageNumber - 1) * pageSize;
                query = query.Skip(skip).Take(pageSize);
            }
            var items = await query
             .Select(c => new CaseMapDto
             {
                 Id = c.Id,
                 CaseNumber = c.CaseNumber,
                 Status = (int)c.Status,
                 Latitude = c.Latitude,
                 CaseType = (int)c.CaseType,
                 Longitude = c.Longitude,
                 CityId = c.CityId,
                 CityNameAr = c.City.ArabicName,
                 CityNameEn = c.City.EnglishName,
                 ZoneId = c.ZoneId,
                 ZoneNameAr = c.Zone.ArabicName,
                 ZoneNameEn = c.Zone.EnglishName,
                 SubzoneId = c.SubzoneId,
                 SubZoneNameAr = c.Subzone.ArabicName,
                 SubZoneNameEn = c.Subzone.EnglishName,
                 AssignmentTimeUtc = c.AssignmentTimeUtc,
                 AssignedSurveyorName = c.AssignedSurveyorId ?? "",
                 RegistrationTimeUtc = c.CreatedTimeUtc,
                 AssignedSurveyorId = c.AssignedSurveyorId ?? "",
                 EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
             })
             .ToListAsync();

            return new PagedResult<CaseMapDto>
            {
                TotalCount = totalCount,
                Items = items
            };
        }



        public async Task<List<CaseMapDto>> GetAllCasesAsync()
        {
            return await dbContext.Cases
                        .AsNoTracking()
                        .Select(c => new CaseMapDto
                        {
                            Id = c.Id,
                            CaseNumber = c.CaseNumber,
                            Status = (int)c.Status,
                            Latitude = c.Latitude,
                            Longitude = c.Longitude,
                            CityId = c.CityId,
                            CityNameAr = c.City.ArabicName,
                            CityNameEn = c.City.EnglishName,
                            ZoneId = c.ZoneId,
                            ZoneNameAr = c.Zone.ArabicName,
                            ZoneNameEn = c.Zone.EnglishName,
                            SubzoneId = c.SubzoneId,
                            SubZoneNameAr = c.Subzone.ArabicName,
                            SubZoneNameEn = c.Subzone.EnglishName,
                            RegistrationTimeUtc = c.CreatedTimeUtc,
                            AssignedSurveyorId = c.AssignedSurveyorId ?? "",
                            EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
                        })
                        .ToListAsync();
        }

        public async Task<CaseDetailsDto?> GetCaseDetailsAsync(string caseId)
        {
            return await dbContext.Cases
                .AsNoTracking()
                .Where(c => c.Id == caseId)
                .Select(c => new CaseDetailsDto
                {
                    Id = c.Id,
                    CaseNumber = c.CaseNumber,
                    Status = (int)c.Status,
                    CaseType = (int)c.CaseType,
                    Latitude = c.Latitude,
                    Longitude = c.Longitude,
                    CityId = c.CityId,
                    CityNameAr = c.City.ArabicName,
                    CityNameEn = c.City.EnglishName,
                    ZoneId = c.ZoneId,
                    ZoneNameAr = c.Zone.ArabicName,
                    ZoneNameEn = c.Zone.EnglishName,
                    SubzoneId = c.SubzoneId,
                    SubZoneNameAr = c.Subzone.ArabicName,
                    SubZoneNameEn = c.Subzone.EnglishName,
                    CreatedTimeUtc = c.CreatedTimeUtc,
                    AssignmentTimeUtc = c.AssignmentTimeUtc,
                    ArrivalTimeUtc = c.ArrivalTimeUtc,
                    ClosedTimeUtc = c.ClosedTimeUtc,
                    AssignedSurveyorId = c.AssignedSurveyorId ?? "",
                    AssignedSurveyor = !string.IsNullOrEmpty(c.AssignedSurveyorId) ? c.Surveyor.Name : "",
                    EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
                })
                .FirstOrDefaultAsync();
        }


        public async Task<Result<object>> CreateCaseAsync(CreateCaseRequest request, CancellationToken cancellationToken)
        {
            var entity = new CaseEntity
            {
                Id = Guid.NewGuid().ToString(),
                CaseNumber = request.CaseNumber,
                CaseType = request.CaseType,
                Latitude = request.Latitude,
                Longitude = request.Longitude,
                Status = CaseStatus.Registered,
                CityId = request.CityId,
                ZoneId = request.ZoneId,
                SubzoneId = request.SubzoneId
            };

            dbContext.Cases.Add(entity);
            await dbContext.SaveChangesAsync(cancellationToken);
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
            });
            var evt = new EventEnvelope<CaseEventPayload>
            {
                EventType = EventTypes.CaseCreated,
                PartitionKey = $"case-{entity.Id}",
                EntityType = "Case",
                EntityId = entity.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new CaseEventPayload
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
            entity.Status = CaseStatus.Assigned;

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
            entity.Status = CaseStatus.Assigned;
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
                    AssignmentTimeUtc = DateTime.UtcNow,
                    CreatedTimeUtc = DateTime.UtcNow,
                    CaseType = entity.CaseType,
                    AssignedSurveyorId = entity.AssignedSurveyorId,
                    AssignedSurveyorName= entity.AssignedSurveyorId,
                    ReasonCode = request.ReasonCode,
                    CityId = entity.CityId,
                    ZoneId = entity.ZoneId,
                    SubzoneId = entity.SubzoneId,
                    Status = entity.Status,
                    Latitude = entity.Latitude,
                    Longitude = entity.Longitude,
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





        #region Helper Methods

        private IQueryable<CaseEntity> ApplyCaseFilters(IQueryable<CaseEntity> query, CaseFilterRequest filter)
        {
            if (!string.IsNullOrWhiteSpace(filter.CaseNumber))
                query = query.Where(c => c.CaseNumber.Contains(filter.CaseNumber));

            if (filter.CaseType > 0)
                query = query.Where(c => (int)c.CaseType == filter.CaseType.Value);

            if (filter.Status > 0)
                query = query.Where(c => (int)c.Status == filter.Status.Value);

            if (!string.IsNullOrWhiteSpace(filter.AssignedSurveyorId))
                query = query.Where(c => c.AssignedSurveyorId == filter.AssignedSurveyorId);

            if (filter.CityId > 0)
                query = query.Where(c => c.CityId == filter.CityId.Value);

            if (filter.ZoneId > 0)
                query = query.Where(c => c.ZoneId == filter.ZoneId.Value);

            if (filter.SubzoneId > 0)
                query = query.Where(c => c.SubzoneId == filter.SubzoneId.Value);

            if (filter.FromDateUtc.HasValue)
                query = query.Where(c => c.CreatedTimeUtc >= filter.FromDateUtc.Value);

            if (filter.ToDateUtc.HasValue)
                query = query.Where(c => c.CreatedTimeUtc <= filter.ToDateUtc.Value);
            


            return query;
        }


        #endregion

        public async Task ClearAllAsync()
        {
            await caseCacheRepository.ClearAllAsync();
        }
    }
}
