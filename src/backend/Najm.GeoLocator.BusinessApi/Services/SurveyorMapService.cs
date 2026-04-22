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

namespace Najm.GeoLocator.BusinessApi.Services
{
    public class SurveyorMapService(
                    GeoLocatorDbContext dbContext,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<SurveyorMapService> logger) : ISurveyorMapService
    {
        public async Task<List<SurveyorMapDto>> GetAllSurveyorsAsync(SurveyorFilterRequest filter)
        {
            var query = ApplyFilters(dbContext.Surveyors.AsNoTracking(), filter);

            return await query.Select(s =>
                            new SurveyorMapDto
                            {
                                SurveyorId = s.Id,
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
                                AssignedCaseCount = s.Cases.Count(c => c.Status == CaseStatus.Assigned)
                            })
                            .ToListAsync();
        }

        public async Task<PagedResult<SurveyorMapDto>> GetSurveyorsPaginationAsync(SurveyorFilterRequest filter)
        {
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
                    SurveyorId = s.Id,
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
                    AssignedCaseCount = s.Cases.Count(c => c.Status == CaseStatus.Assigned)
                })
                .ToListAsync();

            return new PagedResult<SurveyorMapDto>
            {
                TotalCount = totalCount,
                Items = items
            };
        }



        public async Task<List<SurveyorCaseMapDto>> GetSurveyorCasesAsync(string surveyorId)
        {
            return await dbContext.Cases
                .AsNoTracking()
                .Where(c => c.AssignedSurveyorId == surveyorId)
                .Select(c => new SurveyorCaseMapDto
                {
                    CaseId = c.Id,
                    CaseMap = new CaseMapDto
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
                        RegistrationTimeUtc = c.CreatedTimeUtc,
                        AssignedSurveyorId = c.AssignedSurveyorId ?? "",
                        EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
                    },
                    Status = (int)c.Status,
                    Latitude = c.Latitude,
                    Longitude = c.Longitude,
                    EtaMinutes = c.AssignmentTimeUtc != null ? EF.Functions.DateDiffMinute(c.CreatedTimeUtc, c.AssignmentTimeUtc.Value) : 0,
                    DistanceFromSurveyorKm = 0, //Front
                    Priority = 0,//
                    RegistrationTimeUtc = c.CreatedTimeUtc,
                    AssignmentTimeUtc = c.AssignmentTimeUtc,
                    ArrivalTimeUtc = c.ArrivalTimeUtc,
                })
                .ToListAsync();
        }

        public async Task<List<ReassignmentCandidateDto>> GetAvailableSurveyorsForReassignmentAsync(string caseId)
        {
            var assignedSurveyorId = await dbContext.Cases.AsNoTracking()
                                            .Where(c => c.Id == caseId)
                                            .Select(c => c.AssignedSurveyorId)
                                            .FirstOrDefaultAsync();

            return await dbContext.Surveyors
                .AsNoTracking()
                .Where(s => s.Status == SurveyorStatus.Active
                       && (string.IsNullOrEmpty(assignedSurveyorId) || s.Id != assignedSurveyorId))
                .Select(s => new ReassignmentCandidateDto
                {
                    SurveyorId = s.Id,
                    SurveyorName = s.Name,
                    ActiveCasesCount = s.Cases.Count(c => c.Status == CaseStatus.Assigned),
                    DistanceToCaseKm = 0,
                    Status = (int)s.Status
                })
                //.OrderBy(x => x.DistanceToCaseKm).ThenBy(x => x.ActiveCasesCount)
                .OrderBy(x => x.ActiveCasesCount)
                .ToListAsync();
        }


        public async Task<Result<object>> CreateSurveyorAsync(CreateSurveyorRequest request, CancellationToken cancellationToken)
        {
            var entity = new SurveyorEntity
            {
                Id = Guid.NewGuid().ToString(),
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
                    Name = entity.Id,
                    NewStatus = request.Status,
                    VehicleType = Enum.TryParse<VehicleType>(request.VehicleType.ToString(), out var vehicleType) ? vehicleType : VehicleType.Car,
                    CityId = request.CityId,
                    ZoneId = request.ZoneId,
                    SubzoneId = request.SubzoneId
                }
            };

            await eventPublisher.PublishAsync(hubNames.SurveyorEvent, evt, cancellationToken);
            return Result<object>.Success(new { entity.Id, entity.Name });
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

        public static double CalculateDistanceKm(
            double lat1, double lon1,
            double lat2, double lon2)
        {
            const double R = 6371;

            double dLat = ToRadians(lat2 - lat1);
            double dLon = ToRadians(lon2 - lon1);

            double a =
                Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

            double c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));

            return R * c;
        }

        private static double ToRadians(double angle)
        {
            return angle * Math.PI / 180;
        }

        #endregion
    }
}
