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
using Najm.GeoLocator.Shared.Data.Entities.Location;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.EventHub;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using Najm.GeoLocator.Shared.Service.Interface;
using System.Net.NetworkInformation;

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
            //var cachedSurveyor = await surveyorCacheRepository.GetSurveyorDetailsAsync(surveyorId, true);
            //if (cachedSurveyor != null) return cachedSurveyor;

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
            //var cachedSurveyors = await surveyorCacheRepository.GetSurveyorsAsync(filter, true);
            //if (cachedSurveyors != null && cachedSurveyors.Count > 0) return cachedSurveyors;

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
            //var pagedCachedSurveyors = await surveyorCacheRepository.GetSurveyorsPaginationAsync(filter, true);
            //if (pagedCachedSurveyors != null && pagedCachedSurveyors.TotalCount > 0)
            //    return pagedCachedSurveyors;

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
            //var cachedSurveyors = await surveyorCacheRepository.GetSurveyorsAsync(new SurveyorFilterRequest
            //{
            //    Status = (int)SurveyorStatus.Active
            //}, true);
            //if (cachedSurveyors != null && cachedSurveyors.Count > 0)
            //{ 
            //    return cachedSurveyors.Select(s => new ReassignmentCandidateDto
            //    {
            //        SurveyorId = s.Id,
            //        SurveyorName = s.Name,
            //        ActiveCasesCount = s.AssignedCaseCount,
            //        DistanceToCaseKm = 0,
            //        Status = s.Status
            //    })
            //    .OrderBy(x => x.ActiveCasesCount)
            //    .ToList();
            //} 

            return await dbContext.Surveyors
                .AsNoTracking()
                .Where(s => s.Status == SurveyorStatus.Active)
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


        public async Task<bool> CreateSurveyorAsync(CreateSurveyorRequest request, CancellationToken cancellationToken)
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
                    Name = entity.Name,
                    NewStatus = entity.Status,
                    VehicleType = entity.VehicleType,
                    Latitude = entity.Latitude,
                    Longitude = entity.Longitude,
                    CityId = entity.CityId,
                    ZoneId = entity.ZoneId,
                    SubzoneId = entity.SubzoneId
                }
            };

            await eventPublisher.PublishAsync(hubNames.SurveyorEvent, evt, cancellationToken);
            return true;
        }


        public async Task<bool> UpdateSurveyorAsync(UpdateSurveyorRequest request, CancellationToken cancellationToken)
        { 
            var surveyor = await surveyorCacheRepository.GetSurveyorDetailsAsync(request.Id, true);
            if(surveyor == null) return false;

            var entity = surveyor.ToSurveyorEntity(); 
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

            var evt = new EventEnvelope<SurveyorStatusChangedPayload>
            {
                EventType = EventTypes.SurveyorUpdated,
                PartitionKey = $"surveyor-{entity.Id}",
                EntityType = "Surveyor",
                EntityId = entity.Id,
                Source = new() { System = "GeoLocator.BackendBusinessApi", Channel = "REST", ClientType = "AngularUI" },
                Payload = new SurveyorStatusChangedPayload
                {
                    SurveyorId = entity.Id,
                    Name = entity.Name,
                    NewStatus = entity.Status,
                    VehicleType = entity.VehicleType,
                    Latitude = entity.Latitude,
                    Longitude = entity.Longitude,
                    CityId = entity.CityId,
                    ZoneId = entity.ZoneId,
                    SubzoneId = entity.SubzoneId
                }
            };

            await eventPublisher.PublishAsync(hubNames.SurveyorEvent, evt, cancellationToken);
            return true;
        }



        #region Private Helper Methods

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

        #endregion
    }
}
