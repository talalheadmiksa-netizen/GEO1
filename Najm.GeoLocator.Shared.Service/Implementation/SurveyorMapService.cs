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
    public class SurveyorMapService(
                    GeoLocatorDbContext dbContext,
                    ISurveyorCacheRepository surveyorCacheRepository,
                    ICaseCacheRepository caseCacheRepository,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<SurveyorMapService> logger) : ISurveyorMapService
    {

        public async Task<SurveyorMapDto?> GetSurveyorDetailsAsync(string surveyorId)
        {
            var cachedSurveyor = await GetSurveyorFromCache(surveyorId);
            if (cachedSurveyor != null) return cachedSurveyor;

            return await dbContext.Surveyors
                .AsNoTracking()
                .Where(s => s.Id == surveyorId)
                .Select(s => new SurveyorMapDto
                {
                    Id = s.Id,
                    Name = s.Name,
                    Status = (int)s.Status,
                    Latitude = s.Latitude,
                    Longitude = s.Longitude,
                    CityId = s.CityId,
                    VehicleType = (int)s.VehicleType,
                    CityNameAr = s.City.ArabicName,
                    CityNameEn = s.City.EnglishName,
                    ZoneId = s.ZoneId,
                    ZoneNameAr = s.Zone.ArabicName,
                    ZoneNameEn = s.Zone.EnglishName,
                    SubzoneId = s.SubzoneId,
                    SubZoneNameAr = s.Subzone.ArabicName,
                    SubZoneNameEn = s.Subzone.EnglishName,
                    AssignedCaseCount = s.Cases.Count()
                })
                .FirstOrDefaultAsync();
        }
   
        public async Task<List<SurveyorMapDto>> GetSurveyorsAsync(SurveyorFilterRequest filter)
        {
            var cachedSurveyors = await surveyorCacheRepository.GetSurveyorsAsync(filter, true);
            if (cachedSurveyors != null && cachedSurveyors.Count > 0) return cachedSurveyors;

            var query = ApplyFilters(dbContext.Surveyors.AsNoTracking(), filter);

            return await query.Select(s =>
                            new SurveyorMapDto
                            {
                                Id = s.Id,
                                Name = s.Name,
                                Status = (int)s.Status,
                                VehicleType = (int)s.VehicleType,
                                Latitude = s.Latitude,
                                Longitude = s.Longitude,
                                CityId = s.CityId,
                                CityNameAr = s.City.ArabicName,
                                CityNameEn = s.City.EnglishName,
                                ZoneId = s.ZoneId,
                                ZoneNameAr = s.Zone.ArabicName,
                                ZoneNameEn = s.Zone.EnglishName,
                                SubzoneId = s.SubzoneId,
                                SubZoneNameAr = s.Subzone.ArabicName,
                                SubZoneNameEn = s.Subzone.EnglishName,
                                AssignedCaseCount = s.Cases.Count()
                            })
                            .ToListAsync();
        }

        public async Task<PagedResult<SurveyorMapDto>> GetSurveyorsPaginationAsync(SurveyorFilterRequest filter)
        {
            var pagedCachedSurveyors = await surveyorCacheRepository.GetSurveyorsPaginationAsync(filter, true);
            if (pagedCachedSurveyors != null && pagedCachedSurveyors.TotalCount > 0)
                return pagedCachedSurveyors;

            int pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
            int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;

            var query = ApplyFilters(dbContext.Surveyors.AsNoTracking(), filter);

            var totalCount = await query.CountAsync();
            // 🔹 Apply pagination
            if (filter.PageNumber > 0 && filter.PageSize > 0)
            {
                int skip = (pageNumber - 1) * pageSize;
                query = query.Skip(skip).Take(pageSize);
            }
            var items = await query
                .Select(s => new SurveyorMapDto
                {
                    Id = s.Id,
                    Name = s.Name,
                    Status = (int)s.Status,
                    Latitude = s.Latitude,
                    Longitude = s.Longitude,
                    CityId = s.CityId,
                    VehicleType = (int)s.VehicleType,
                    CityNameAr = s.City.ArabicName,
                    CityNameEn = s.City.EnglishName,
                    ZoneId = s.ZoneId,
                    ZoneNameAr = s.Zone.ArabicName,
                    ZoneNameEn = s.Zone.EnglishName,
                    SubzoneId = s.SubzoneId,
                    SubZoneNameAr = s.Subzone.ArabicName,
                    SubZoneNameEn = s.Subzone.EnglishName,
                    AssignedCaseCount = s.Cases.Where(a => a.Status == CaseStatus.Assigned).Count()
                })
                .ToListAsync();

            return new PagedResult<SurveyorMapDto>
            {
                TotalCount = totalCount,
                Items = items
            };
        }

        public async Task<List<ReassignmentCandidateDto>> GetAvailableSurveyorsForReassignmentAsync(string caseId)
        {
            var cachedSurveyors = await surveyorCacheRepository.GetSurveyorsAsync(new SurveyorFilterRequest
            {
                Status = (int)SurveyorStatus.Active
            }, true);
            if (cachedSurveyors != null && cachedSurveyors.Count > 0)
            {
                return cachedSurveyors.Select(s => new ReassignmentCandidateDto
                {
                    SurveyorId = s.Id,
                    SurveyorName = s.Name,
                    ActiveCasesCount = s.AssignedCaseCount,
                    DistanceToCaseKm = 0,
                    Status = s.Status
                })
                .OrderBy(x => x.ActiveCasesCount)
                .ToList();
            }

            var caseEntity = await dbContext.Cases.FindAsync(caseId);
            return await dbContext.Surveyors.Include(aa => aa.Cases)
                .AsNoTracking()
                .Where(s => s.Status == SurveyorStatus.Active && s.CityId == caseEntity.CityId)
                .Select(s => new ReassignmentCandidateDto
                {
                    SurveyorId = s.Id,
                    SurveyorName = s.Name,
                    ActiveCasesCount = s.Cases.Where(a => a.Status == CaseStatus.Assigned).Count(),
                    DistanceToCaseKm = 0,
                    Status = (int)s.Status
                })
                .OrderBy(x => x.ActiveCasesCount)
                .ToListAsync();
        }

        public async Task<List<LookupDto<string>>> GetSurveyorsLookupAsync()
        {
            return await dbContext.Surveyors.AsNoTracking().Select(s => new LookupDto<string>
            {
                Id = s.Id,
                Name = !string.IsNullOrEmpty(s.Name) ? s.Name : s.Id
            })
            .ToListAsync();
        }

        public async Task<SurveyorMapDto> CreateSurveyorAsync(CreateSurveyorRequest request, CancellationToken cancellationToken)
        {
            var entity = new SurveyorEntity
            {
                Id = Guid.NewGuid().ToString(),
                Name = request.Name,
                Status = (SurveyorStatus)request.Status,
                VehicleType = (VehicleType)request.VehicleType,
                Latitude = request.Latitude,
                Longitude = request.Longitude,
                CityId = request.CityId,
                ZoneId = request.ZoneId,
                SubzoneId = request.SubzoneId,
                LastLocationUpdateUtc = DateTime.UtcNow
            };

            dbContext.Surveyors.Add(entity);
            await dbContext.SaveChangesAsync(cancellationToken);

            var surveyorDto = entity.ToSurveyorMapDto(0);
            await surveyorCacheRepository.UpsertAsync(surveyorDto);

            var desc = $"Surveyor '{surveyorDto.Name}' created successfully";
            await PublishAuditEventAsync(EventTypes.SurveyorCreated, surveyorDto, desc);
            return surveyorDto;
        }

        public async Task<bool> UpdateSurveyorAsync(UpdateSurveyorRequest request, CancellationToken cancellationToken)
        {
            var surveyorDto = await surveyorCacheRepository.GetSurveyorDetailsAsync(request.Id, true);
            if (surveyorDto == null) return false;

            var entity = surveyorDto.ToSurveyorEntity();
            entity.Name = request.Name;
            entity.Status = (SurveyorStatus)request.Status;
            entity.VehicleType = (VehicleType)request.VehicleType;
            entity.Latitude = request.Latitude;
            entity.Longitude = request.Longitude;
            entity.CityId = request.CityId;
            entity.ZoneId = request.ZoneId;
            entity.SubzoneId = request.SubzoneId;
            entity.LastLocationUpdateUtc = DateTime.UtcNow;
            await dbContext.SaveChangesAsync(cancellationToken);

            surveyorDto = entity.ToSurveyorMapDto(surveyorDto.AssignedCaseCount);
            await surveyorCacheRepository.UpsertAsync(surveyorDto);

            var desc = $"Surveyor '{surveyorDto.Name}' updated successfully";
            await PublishAuditEventAsync(EventTypes.SurveyorUpdated, surveyorDto, desc);
            return true;
        }



        #region Private Helper Methods
        private async Task<SurveyorMapDto?> GetSurveyorFromCache(string surveyorId)
        {
            var cachedSurveyor = await surveyorCacheRepository.GetSurveyorDetailsAsync(surveyorId, true);
            if (cachedSurveyor != null)
            {
                var City = dbContext.Cities.FirstOrDefault(c => c.Id == cachedSurveyor.CityId);
                if (City != null)
                {
                    cachedSurveyor.CityNameAr = City.ArabicName;
                    cachedSurveyor.CityNameEn = City.EnglishName;
                }
                var Zone = dbContext.Zones.FirstOrDefault(c => c.Id == cachedSurveyor.ZoneId);
                if (Zone != null)
                {
                    cachedSurveyor.ZoneNameAr = Zone.ArabicName;
                    cachedSurveyor.ZoneNameEn = Zone.EnglishName;
                }
                var SubZone = dbContext.Subzones.FirstOrDefault(c => c.Id == cachedSurveyor.SubzoneId);
                if (SubZone != null)
                {
                    cachedSurveyor.SubZoneNameAr = SubZone.ArabicName;
                    cachedSurveyor.SubZoneNameEn = SubZone.EnglishName;
                }
                return cachedSurveyor;
            }

            return null;
        }
        private IQueryable<SurveyorEntity> ApplyFilters(IQueryable<SurveyorEntity> query, SurveyorFilterRequest request)
        {
            if (!string.IsNullOrWhiteSpace(request.Search))
                query = query.Where(s => s.Name.Contains(request.Search));

            if (request.Status > 0)
                query = query.Where(s => (int)s.Status == request.Status.Value);

            if (request.VehicleType > 0)
                query = query.Where(s => (int)s.VehicleType == request.VehicleType.Value);

            if (request.CityId > 0)
                query = query.Where(s => s.CityId == request.CityId.Value);

            if (request.ZoneId > 0)
                query = query.Where(s => s.ZoneId == request.ZoneId.Value);

            if (request.SubzoneId > 0)
                query = query.Where(s => s.SubzoneId == request.SubzoneId.Value);

            return query;
        }
        private async Task PublishAuditEventAsync(string eventType, SurveyorMapDto surveyorDto, string description = "")
        {
            var auditEvent = new EventEnvelope<AuditTrailPayload>
            {
                EventType = eventType,
                PartitionKey = $"audit-surveyor-{surveyorDto.Id}",
                EntityType = nameof(SurveyorEntity),
                EntityId = surveyorDto.Id,
                Source = new() { System = "GeoLocator.BusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new AuditTrailPayload
                {
                    AuditType = eventType,
                    EntityId = surveyorDto.Id,
                    EntityType = nameof(SurveyorEntity),
                    PerformedBy = nameof(SurveyorMapService),
                    PerformedAtUtc = DateTime.UtcNow,
                    Description = description,
                    DataJson = JsonSerializer.Serialize(surveyorDto)
                }
            };
            await eventPublisher.PublishAsync(hubNames.AuditTrail, auditEvent);
        }

        #endregion
    }
}
