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
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.EventHub;
using Najm.GeoLocator.Shared.Redis.Repositories;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

namespace Najm.GeoLocator.BusinessApi.Services
{
    public class CaseMapService(
                    GeoLocatorDbContext dbContext,
                    ICaseCacheRepository caseCacheRepository,
                    ISurveyorCacheRepository surveyorCacheRepository,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<CaseMapService> logger) : ICaseMapService
    {
        public async Task<List<CaseMapDto>> GetCasesAsync(CaseFilterRequest filter)
        {
            var cachedCases = await caseCacheRepository.GetCasesAsync(filter);
            if (cachedCases != null && cachedCases.Count > 0) return cachedCases;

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
            .OrderByDescending(c => c.CaseType)
            .ToListAsync();
        }

        public async Task<PagedResult<CaseMapDto>> GetCasesPaginationAsync(CaseFilterRequest filter)
        {
            var pagedCachedCases = await caseCacheRepository.GetCasesPaginationAsync(filter);
            if (pagedCachedCases != null && pagedCachedCases.TotalCount > 0)
                return pagedCachedCases;

            int pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
            int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;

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

        public async Task<CaseMapDto?> GetCaseDetailsAsync(string caseId)
        {
            var cachedCase = await caseCacheRepository.GetCaseDetailsAsync(caseId);
            if (cachedCase != null) return cachedCase;

            return await dbContext.Cases
                .AsNoTracking()
                .Where(c => c.Id == caseId)
                .Select(c => new CaseMapDto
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
                    RegistrationTimeUtc = c.CreatedTimeUtc,
                    AssignmentTimeUtc = c.AssignmentTimeUtc,
                    ArrivalTimeUtc = c.ArrivalTimeUtc,
                    ClosedTimeUtc = c.ClosedTimeUtc,
                    AssignedSurveyorId = c.AssignedSurveyorId ?? "",
                    AssignedSurveyorName = !string.IsNullOrEmpty(c.AssignedSurveyorId) ? c.Surveyor.Name : "",
                    EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
                })
                .FirstOrDefaultAsync();
        }

        public async Task<List<CaseMapDto>> GetCasesBySurveyorIdAsync(string surveyorId)
        {
            var cachedCases = await caseCacheRepository.GetCasesAsync(new CaseFilterRequest { AssignedSurveyorId = surveyorId });
            if (cachedCases != null && cachedCases.Count > 0) return cachedCases;

            return await dbContext.Cases
                .AsNoTracking()
                .Where(c => c.AssignedSurveyorId == surveyorId)
                .Select(c => c.ToCaseMapDto())
                .ToListAsync();
        }

        public async Task<Result<object>> CreateCaseAsync(CreateCaseRequest request, CancellationToken cancellationToken)
        {
            var caseMapDto = new CaseMapDto
            {
                Id = Guid.NewGuid().ToString(),
                CaseNumber = request.CaseNumber,
                CaseType = (int)request.CaseType,
                Latitude = request.Latitude,
                Longitude = request.Longitude,
                Status = (int)CaseStatus.Registered,
                CityId = request.CityId,
                ZoneId = request.ZoneId,
                SubzoneId = request.SubzoneId
            };

            await caseCacheRepository.UpsertAsync(caseMapDto);
            var evt = new EventEnvelope<CaseEventPayload>
            {
                EventType = EventTypes.CaseCreated,
                PartitionKey = $"case-{caseMapDto.Id}",
                EntityType = "Case",
                EntityId = caseMapDto.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new CaseEventPayload
                {
                    CaseId = caseMapDto.Id,
                    CaseNumber = caseMapDto.CaseNumber,
                    CaseType = (CaseType)caseMapDto.CaseType,
                    Latitude = caseMapDto.Latitude,
                    Longitude = caseMapDto.Longitude,
                    CreatedTimeUtc = caseMapDto.RegistrationTimeUtc,
                    CityId = caseMapDto.CityId,
                    ZoneId = caseMapDto.ZoneId,
                    SubzoneId = caseMapDto.SubzoneId
                }
            };

            await eventPublisher.PublishAsync(hubNames.CaseEvent, evt, cancellationToken);
            return Result<object>.Success(new { caseMapDto.Id, caseMapDto.CaseNumber });
        }

        public async Task<Result<object>> AssignCaseAsync(AssignCaseRequest request, CancellationToken cancellationToken)
        {
            var caseDto = await GetCaseDetailsAsync(request.CaseId);
            if (caseDto is null)
                return Result<object>.Failure("CASE_NOT_FOUND", $"Case '{request.CaseId}' was not found.");

            caseDto.AssignedSurveyorId = request.SurveyorId;
            caseDto.AssignmentTimeUtc = DateTime.UtcNow;
            caseDto.Status = (int)CaseStatus.Assigned;
            await caseCacheRepository.UpsertAsync(caseDto);

            var surveyor = await surveyorCacheRepository.GetSurveyorDetailsAsync(caseDto.AssignedSurveyorId, true);

            var surveyorEvt = new EventEnvelope<SurveyorStatusChangedPayload>
            {
                EventType = EventTypes.SurveyorCreated,
                PartitionKey = $"surveyor-{surveyor.Id}",
                EntityType = "Surveyor",
                EntityId = surveyor.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new SurveyorStatusChangedPayload
                {
                    SurveyorId = surveyor.Id,
                    PreviousStatus = (SurveyorStatus)surveyor.Status,
                    Name = surveyor.Name,
                    NewStatus = (SurveyorStatus)surveyor.Status,
                    VehicleType = (VehicleType)surveyor.VehicleType,
                    AssignedCaseCount = surveyor.AssignedCaseCount,
                    CityId = surveyor.CityId,
                    ZoneId = surveyor.ZoneId,
                    SubzoneId = surveyor.SubzoneId
                }
            };

            var evt = new EventEnvelope<CaseAssignedPayload>
            {
                EventType = EventTypes.CaseAssigned,
                PartitionKey = $"case-{caseDto.Id}",
                EntityType = "Case",
                EntityId = caseDto.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new CaseAssignedPayload
                {
                    CaseId = caseDto.Id,
                    CaseNumber = caseDto.CaseNumber,
                    AssignedSurveyorId = request.SurveyorId,
                    AssignmentTimeUtc = caseDto.AssignmentTimeUtc!.Value,
                    CreatedTimeUtc = caseDto.RegistrationTimeUtc,
                    CaseType = (CaseType)caseDto.CaseType,
                    Latitude = caseDto.Latitude,
                    Longitude = caseDto.Longitude,
                    CityId = caseDto.CityId,
                    ZoneId = caseDto.ZoneId,
                    SubzoneId = caseDto.SubzoneId
                }
            };

            await eventPublisher.PublishAsync(hubNames.CaseEvent, evt, cancellationToken);
            await eventPublisher.PublishAsync(hubNames.SurveyorEvent, surveyorEvt, cancellationToken);
            return Result<object>.Success(new { caseDto.Id, request.SurveyorId });
        }

        public async Task<Result<object>> ReassignCaseAsync(ReassignCaseRequest request, CancellationToken cancellationToken)
        {
            var caseDto = await GetCaseDetailsAsync(request.CaseId);
            if (caseDto is null)
                return Result<object>.Failure("CASE_NOT_FOUND", $"Case '{request.CaseId}' was not found.");

            var previousSurveyorId = caseDto.AssignedSurveyorId;
            caseDto.AssignedSurveyorId = request.NewSurveyorId;
            caseDto.AssignmentTimeUtc = DateTime.UtcNow;
            caseDto.Status = (int)CaseStatus.Assigned;



            await caseCacheRepository.UpsertAsync(caseDto);
            var reassignEvent = new EventEnvelope<CaseReassignedPayload>
            {
                EventType = EventTypes.CaseReassigned,
                PartitionKey = $"case-{caseDto.Id}",
                EntityType = "Case",
                EntityId = caseDto.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new CaseReassignedPayload
                {
                    CaseId = caseDto.Id,
                    CaseNumber = caseDto.CaseNumber,
                    PreviousSurveyorId = previousSurveyorId ?? string.Empty,
                    NewSurveyorId = request.NewSurveyorId,
                    ReassignedAtUtc = DateTime.UtcNow,
                    AssignmentTimeUtc = DateTime.UtcNow,
                    CreatedTimeUtc = DateTime.UtcNow,
                    CaseType = (CaseType)caseDto.CaseType,
                    AssignedSurveyorId = caseDto.AssignedSurveyorId,
                    AssignedSurveyorName = caseDto.AssignedSurveyorId,
                    ReasonCode = request.ReasonCode,
                    CityId = caseDto.CityId,
                    ZoneId = caseDto.ZoneId,
                    SubzoneId = caseDto.SubzoneId,
                    Status = (CaseStatus)caseDto.Status,
                    Latitude = caseDto.Latitude,
                    Longitude = caseDto.Longitude,
                }
            };
            var surveyor = await surveyorCacheRepository.GetSurveyorDetailsAsync(caseDto.AssignedSurveyorId, true);

            var surveyorEvt = new EventEnvelope<SurveyorStatusChangedPayload>
            {
                EventType = EventTypes.SurveyorCreated,
                PartitionKey = $"surveyor-{surveyor.Id}",
                EntityType = "Surveyor",
                EntityId = surveyor.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new SurveyorStatusChangedPayload
                {
                    SurveyorId = surveyor.Id,
                    PreviousStatus = (SurveyorStatus)surveyor.Status,
                    Name = surveyor.Name,
                    NewStatus = (SurveyorStatus)surveyor.Status,
                    VehicleType = (VehicleType)surveyor.VehicleType,
                    AssignedCaseCount = surveyor.AssignedCaseCount,
                    CityId = surveyor.CityId,
                    ZoneId = surveyor.ZoneId,
                    SubzoneId = surveyor.SubzoneId
                }
            };



            var auditEvent = new EventEnvelope<AuditTrailPayload>
            {
                EventType = EventTypes.CaseReassignmentAudited,
                PartitionKey = $"audit-case-{caseDto.Id}",
                EntityType = "Audit",
                EntityId = caseDto.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new AuditTrailPayload
                {
                    AuditType = "CaseReassignment",
                    EntityId = caseDto.Id,
                    EntityType = "Case",
                    PerformedBy = "POC-Dispatcher",
                    PerformedAtUtc = DateTime.UtcNow,
                    Description = $"Case '{caseDto.CaseNumber}' reassigned from '{previousSurveyorId}' to '{request.NewSurveyorId}'.",
                    Data = new() { ["previousSurveyorId"] = previousSurveyorId, ["newSurveyorId"] = request.NewSurveyorId, ["reasonCode"] = request.ReasonCode }
                }
            };

            await eventPublisher.PublishAsync(hubNames.CaseEvent, reassignEvent, cancellationToken);
            await eventPublisher.PublishAsync(hubNames.SurveyorEvent, surveyorEvt, cancellationToken);
            await eventPublisher.PublishAsync(hubNames.AuditTrail, auditEvent, cancellationToken);

            return Result<object>.Success(new { caseDto.Id, request.NewSurveyorId });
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

    }
}
