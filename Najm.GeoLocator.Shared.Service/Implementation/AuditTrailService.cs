using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.Shared.Service.Implementation
{
    public class AuditTrailService(
                    GeoLocatorDbContext dbContext,
                    ICaseMapService caseMapService,
                    ISurveyorMapService surveyorMapService, 
                    ILogger<AuditTrailService> logger) : IAuditTrailService
    {
        public async Task<AuditTrailResponseDto?> GetAuditTrailDetailsAsync(AuditTrailFilterRequest filter)
        {
            var query = ApplyFilters(dbContext.AuditTrail.AsNoTracking(), filter);

            object? entityDetails = null;

            if (!string.IsNullOrWhiteSpace(filter.EntityId))
            {
                entityDetails = filter.EntityType == (int)AuditEntityType.CaseEntity
                    ? await caseMapService.GetCaseDetailsAsync(filter.EntityId)
                    : await surveyorMapService.GetSurveyorDetailsAsync(filter.EntityId);
            }

            if (entityDetails == null) 
                return new AuditTrailResponseDto();

            var currentStatus = entityDetails switch
            {
                CaseMapDto caseDto => caseDto.Status,
                SurveyorMapDto surveyorDto => surveyorDto.Status,
                _ => 0
            };

            var auditTrailLogs = await query
                .Select(a => a.ToAuditTrailDto())
                .ToListAsync();

            if (!auditTrailLogs.Any())
                return new AuditTrailResponseDto();

            var firstLog = auditTrailLogs.First();
            var lastLog = auditTrailLogs.Last();

            var summary = new SummaryAuditTrailDto
            {
                Entity = firstLog.EntityType,
                CurrentStatus = currentStatus,
                TotalEvents = auditTrailLogs.Count,
                FirstEvent = firstLog.EventType,
                LastEvent = lastLog.EventType
            };

            return new AuditTrailResponseDto
            {
                AuditTrailLogs = auditTrailLogs,
                Summary = summary
            };
        }
         

        #region Private Helper Methods

        private IQueryable<AuditTrailEntity> ApplyFilters(IQueryable<AuditTrailEntity> query, AuditTrailFilterRequest request)
        {
            if (request.EntityType > 0)
            {
                var entityType = ((AuditEntityType)request.EntityType).ToString();
                query = query.Where(x => x.EntityType == entityType);
            }

            if (!string.IsNullOrWhiteSpace(request.EntityId))
            {
                var entityId = request.EntityId.Trim();
                query = query.Where(x => x.EntityId == entityId);
            }

            if (!string.IsNullOrWhiteSpace(request.EventType))
            {
                query = query.Where(x => x.AuditType == request.EventType);
            }

            if (request.FromUtc.HasValue && request.ToUtc.HasValue)
            {
                var from = request.FromUtc.Value.Date;
                var to = request.ToUtc.Value.Date.AddDays(1);

                query = query.Where(x => x.PerformedAtUtc >= from && x.PerformedAtUtc < to);
            }
            else if (request.FromUtc.HasValue)
            {
                var from = request.FromUtc.Value.Date;
                query = query.Where(x => x.PerformedAtUtc >= from);
            }
            else if (request.ToUtc.HasValue)
            {
                var to = request.ToUtc.Value.Date.AddDays(1);
                query = query.Where(x => x.PerformedAtUtc < to);
            }

            return query;
        }



        #endregion
    }
}
