using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.Shared.Service.Implementation
{
    public class AuditTrailService(
                    GeoLocatorDbContext dbContext, 
                    ILogger<AuditTrailService> logger) : IAuditTrailService
    {
        public async Task<AuditTrailDto?> GetDetailsAsync(long auditTrailId)
        {
            return await dbContext.AuditTrail.AsNoTracking()
                                 .Where(a => a.Id == auditTrailId)
                                 .Select(a => a.ToAuditTrailDto())
                                 .FirstOrDefaultAsync();
        }

        public async Task<PagedResult<AuditTrailDto>> GetPaginationAsync(AuditTrailFilterRequest filter)
        {
            int pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
            int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;

            var query = ApplyFilters(dbContext.AuditTrail.AsNoTracking(), filter);

            var totalCount = await query.CountAsync();
      
            var items = await query.Skip((pageNumber - 1) * pageSize)
                              .Take(pageSize)
                              .Select(a => a.ToAuditTrailDto())
                              .ToListAsync(); 

            return new PagedResult<AuditTrailDto>
            {
                TotalCount = totalCount,
                Items = items
            };
        }





        #region Private Helper Methods

        private IQueryable<AuditTrailEntity> ApplyFilters(IQueryable<AuditTrailEntity> query, AuditTrailFilterRequest request)
        {
            //if (!string.IsNullOrWhiteSpace(request.Search))
            //    query = query.Where(s => s.Name.Contains(request.Search));

            //if (request.Status > 0)
            //    query = query.Where(s => (int)s.Status == request.Status.Value);

            //if (request.VehicleType > 0)
            //    query = query.Where(s => (int)s.VehicleType == request.VehicleType.Value);

            //if (request.CityId > 0)
            //    query = query.Where(s => s.CityId == request.CityId.Value);

            //if (request.ZoneId > 0)
            //    query = query.Where(s => s.ZoneId == request.ZoneId.Value);

            //if (request.SubzoneId > 0)
            //    query = query.Where(s => s.SubzoneId == request.SubzoneId.Value);

            return query;
        }
         


        #endregion
    }
}
