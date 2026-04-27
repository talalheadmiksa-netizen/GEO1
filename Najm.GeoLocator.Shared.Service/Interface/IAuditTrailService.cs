using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.Shared.Service.Interface
{
    public interface IAuditTrailService
    {
        //Queries
        Task<AuditTrailDto?> GetDetailsAsync(long auditTrailId); 
        Task<PagedResult<AuditTrailDto>> GetPaginationAsync(AuditTrailFilterRequest filter);  
    }
}
