using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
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
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using Najm.GeoLocator.Shared.Service.Interface;
using System.Text.Json;

namespace Najm.GeoLocator.Shared.Service.Implementation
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
            if (cachedCases != null && cachedCases.Count > 0)
                return cachedCases.OrderByDescending(a => a.RegistrationTimeUtc).ToList();

            var query = ApplyCaseFilters(dbContext.Cases.Include(aa => aa.Surveyor).AsNoTracking(), filter);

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
                AssignmentTimeUtc = c.AssignmentTimeUtc,
                ArrivalTimeUtc = c.ArrivalTimeUtc,
                ClosedTimeUtc = c.ClosedTimeUtc,
                AssignedSurveyorId = c.AssignedSurveyorId ?? "",
                AssignedSurveyorName = c.Surveyor != null ? c.Surveyor.Name ?? "" : c.AssignedSurveyorId ?? "",
                EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
            })
            .OrderByDescending(c => c.CaseType).OrderBy(a => a.RegistrationTimeUtc)
            .ToListAsync();
        }

        public async Task<PagedResult<CaseMapDto>> GetCasesPaginationAsync(CaseFilterRequest filter)
        {
            var pagedCachedCases = await caseCacheRepository.GetCasesPaginationAsync(filter);
            if (pagedCachedCases != null && pagedCachedCases.TotalCount > 0)
                return pagedCachedCases;

            int pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
            int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;

            var query = ApplyCaseFilters(dbContext.Cases.Include(aa => aa.Surveyor).AsNoTracking(), filter);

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
                 ArrivalTimeUtc = c.ArrivalTimeUtc,
                 ClosedTimeUtc = c.ClosedTimeUtc,
                 AssignedSurveyorName = c.Surveyor != null ? c.Surveyor.Name ?? "" : c.AssignedSurveyorId ?? "",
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
            var cachedCase = await GetCaseFromCache(caseId);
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
                    ETAArrivalTime = c.ArrivalTimeUtc != null && c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.AssignmentTimeUtc.Value, c.ArrivalTimeUtc.Value) : 0,
                })
                .FirstOrDefaultAsync();
        }

        public async Task<List<CaseMapDto>> GetCasesBySurveyorIdAsync(string surveyorId)
        {
            var cachedCases = await caseCacheRepository.GetCasesAsync(new CaseFilterRequest { AssignedSurveyorId = surveyorId });
            if (cachedCases != null && cachedCases.Count > 0)
            {
                return cachedCases.OrderBy(a => a.CaseType)
                              .ThenBy(a => a.Status)
                                .ThenBy(a => a.AssignmentTimeUtc)
                             .ToList();
            }

            return await dbContext.Cases
                .AsNoTracking()
                .Where(c => c.AssignedSurveyorId == surveyorId).OrderBy(a => a.CaseType).ThenBy(a => a.Status).ThenBy(a => a.AssignmentTimeUtc)
                .Select(c => c.ToCaseMapDto())
                .ToListAsync();
        }

        public async Task<List<LookupDto<string>>> GetCasesLookupAsync()
        {
            return await dbContext.Cases.AsNoTracking().Select(c => new LookupDto<string>
            {
                Id = c.Id,
                Name = c.CaseNumber
            })
            .ToListAsync();
        }

        public async Task<CaseMapDto> CreateCaseAsync(CreateCaseRequest request, CancellationToken cancellationToken)
        {
            var entity = new CaseEntity
            {
                Id = Guid.NewGuid().ToString(),
                CaseNumber = request.CaseNumber,
                CaseType = (CaseType)request.CaseType,
                Status = CaseStatus.Registered,
                Latitude = request.Latitude,
                Longitude = request.Longitude,
                CityId = request.CityId,
                ZoneId = request.ZoneId,
                SubzoneId = request.SubzoneId,
                CreatedTimeUtc = DateTime.UtcNow
            };
            dbContext.Cases.Add(entity);
            await dbContext.SaveChangesAsync(cancellationToken);

            var caseDto = entity.ToCaseMapDto();
            await caseCacheRepository.UpsertAsync(caseDto);

            var desc = $"Case '{caseDto.CaseNumber}' created successfully";
            await PublishAuditEventAsync(EventTypes.CaseCreated, caseDto, desc);
            return caseDto;
        }

        public async Task<bool> UpdateCaseAsync(UpdateCaseRequest request, CancellationToken cancellationToken)
        {
            var caseDto = await caseCacheRepository.GetCaseDetailsAsync(request.Id);
            if (caseDto == null) return false;

            var entity = caseDto.ToCaseEntity();
            entity.CaseNumber = request.CaseNumber;
            entity.Status = (CaseStatus)request.Status;
            entity.CaseType = (CaseType)request.CaseType;
            entity.Latitude = request.Latitude;
            entity.Longitude = request.Longitude;
            entity.CityId = request.CityId;
            entity.ZoneId = request.ZoneId;
            entity.SubzoneId = request.SubzoneId;
            await dbContext.SaveChangesAsync(cancellationToken);

            caseDto = entity.ToCaseMapDto();
            await caseCacheRepository.UpsertAsync(caseDto);

            var desc = $"Case '{caseDto.CaseNumber}' updated successfully";
            await PublishAuditEventAsync(EventTypes.CaseUpdated, caseDto, desc);
            return true;
        }

        public async Task<Result<object>> AssignCaseAsync(AssignCaseRequest request, CancellationToken cancellationToken)
        {
            var caseDto = await GetCaseDetailsAsync(request.CaseId);
            if (caseDto is null)
                return Result<object>.Failure("CASE_NOT_FOUND", $"Case '{request.CaseId}' was not found.");

            var previousSurveyorId = caseDto.AssignedSurveyorId;
            var survyour = await dbContext.Surveyors.FindAsync(request.SurveyorId);
            if (survyour != null)
            {
                caseDto.AssignedSurveyorId = survyour.Id;
                caseDto.AssignedSurveyorName = survyour.Name;
                caseDto.AssignmentTimeUtc = DateTime.UtcNow;
                caseDto.Status = (int)CaseStatus.Assigned;
                await caseCacheRepository.UpsertAsync(caseDto);
                _ = Task.Run(async () =>
                {
                    try
                    {
                        await ProcessReassignEvents(request, caseDto, previousSurveyorId);
                    }
                    catch (Exception ex)
                    {
                        throw ex;
                    }
                });
                return Result<object>.Success(new { caseDto.Id, request.SurveyorId });
            }
            return Result<object>.Failure("ERR_SURVEYOR_NOT_FOUND", $"Case '{request.SurveyorId}' was not found.");
        }


        #region Private Helper Methods
        private async Task ProcessReassignEvents(AssignCaseRequest request, CaseMapDto caseDto, string? previousSurveyorId)
        {
            bool isReassign = !string.IsNullOrEmpty(previousSurveyorId)
                                && previousSurveyorId != request.SurveyorId;

            var reassignEvent = new EventEnvelope<CaseReassignedPayload>
            {
                EventType = isReassign ? EventTypes.CaseReassigned : EventTypes.CaseAssigned,
                PartitionKey = $"case-{caseDto.Id}",
                EntityType = "Case",
                EntityId = caseDto.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new CaseReassignedPayload
                {
                    CaseId = caseDto.Id,
                    CaseNumber = caseDto.CaseNumber,
                    PreviousSurveyorId = previousSurveyorId ?? string.Empty,
                    NewSurveyorId = request.SurveyorId,
                    ReassignedAtUtc = DateTime.UtcNow,
                    AssignmentTimeUtc = DateTime.UtcNow,
                    CreatedTimeUtc = DateTime.UtcNow,
                    CaseType = (CaseType)caseDto.CaseType,
                    AssignedSurveyorId = caseDto.AssignedSurveyorId,
                    AssignedSurveyorName = caseDto.AssignedSurveyorName,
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
                EventType = EventTypes.SurveyorCaseAssigned,
                PartitionKey = $"surveyor-{surveyor.Id}",
                EntityType = "Surveyor",
                EntityId = surveyor.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new SurveyorStatusChangedPayload
                {
                    SurveyorId = surveyor.Id,
                    Name = surveyor.Name,
                    NewStatus = (SurveyorStatus)surveyor.Status,
                    VehicleType = (VehicleType)surveyor.VehicleType,
                    AssignedCaseCount = surveyor.AssignedCaseCount,
                    Latitude = surveyor.Latitude,
                    Longitude = surveyor.Longitude,
                    CityId = surveyor.CityId,
                    ZoneId = surveyor.ZoneId,
                    SubzoneId = surveyor.SubzoneId,
                    NewCaseNumber = caseDto.CaseNumber
                }
            };

            await eventPublisher.PublishAsync(hubNames.CaseEvent, reassignEvent);
            await eventPublisher.PublishAsync(hubNames.SurveyorEvent, surveyorEvt);

            if (!string.IsNullOrEmpty(previousSurveyorId))
            {
                var previousSurveyor = await surveyorCacheRepository.GetSurveyorDetailsAsync(previousSurveyorId, true);
                var previousSurveyorEvt = new EventEnvelope<SurveyorStatusChangedPayload>
                {
                    EventType = EventTypes.SurveyorCaseUnassigned,
                    PartitionKey = $"surveyor-{previousSurveyor.Id}",
                    EntityType = "Surveyor",
                    EntityId = previousSurveyor.Id,
                    Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                    Payload = new SurveyorStatusChangedPayload
                    {
                        SurveyorId = previousSurveyor.Id,
                        Name = previousSurveyor.Name,
                        NewStatus = (SurveyorStatus)previousSurveyor.Status,
                        VehicleType = (VehicleType)previousSurveyor.VehicleType,
                        AssignedCaseCount = previousSurveyor.AssignedCaseCount,
                        Latitude = previousSurveyor.Latitude,
                        Longitude = previousSurveyor.Longitude,
                        CityId = previousSurveyor.CityId,
                        ZoneId = previousSurveyor.ZoneId,
                        SubzoneId = previousSurveyor.SubzoneId,
                        NewCaseNumber = caseDto.CaseNumber
                    }
                };
                await eventPublisher.PublishAsync(hubNames.SurveyorEvent, previousSurveyorEvt);
            }
        }

        private async Task<CaseMapDto?> GetCaseFromCache(string caseId)
        {
            var cachedCase = await caseCacheRepository.GetCaseDetailsAsync(caseId);
            if (cachedCase != null)
            {
                var City = dbContext.Cities.FirstOrDefault(c => c.Id == cachedCase.CityId);
                if (City != null)
                {
                    cachedCase.CityNameAr = City.ArabicName;
                    cachedCase.CityNameEn = City.EnglishName;
                }
                var Zone = dbContext.Zones.FirstOrDefault(c => c.Id == cachedCase.ZoneId);
                if (Zone != null)
                {
                    cachedCase.ZoneNameAr = Zone.ArabicName;
                    cachedCase.ZoneNameEn = Zone.EnglishName;
                }
                var SubZone = dbContext.Subzones.FirstOrDefault(c => c.Id == cachedCase.SubzoneId);
                if (SubZone != null)
                {
                    cachedCase.SubZoneNameAr = SubZone.ArabicName;
                    cachedCase.SubZoneNameEn = SubZone.EnglishName;
                }
                return cachedCase;
            }

            return null;
        }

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

        private async Task PublishAuditEventAsync(string eventType, CaseMapDto caseDto, string description = "")
        {
            var auditEvent = new EventEnvelope<AuditTrailPayload>
            {
                EventType = eventType,
                PartitionKey = $"audit-case-{caseDto.Id}",
                EntityType = nameof(CaseEntity),
                EntityId = caseDto.Id,
                Source = new() { System = "GeoLocator.BusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new AuditTrailPayload
                {
                    AuditType = eventType,
                    EntityId = caseDto.Id,
                    EntityType = nameof(CaseEntity),
                    PerformedBy = nameof(CaseMapService),
                    PerformedAtUtc = DateTime.UtcNow,
                    Description = description,
                    DataJson = JsonSerializer.Serialize(caseDto)
                }
            };
            await eventPublisher.PublishAsync(hubNames.AuditTrail, auditEvent);
        }

        #endregion

    }
}
