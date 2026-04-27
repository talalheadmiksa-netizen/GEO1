using Najm.GeoLocator.Shared.Contracts.Dtos;

namespace Najm.GeoLocator.Shared.Service.Interface
{
    public interface IAuditTrailService
    {
        //Queries
        Task<AuditTrailResponseDto?> GetAuditTrailDetailsAsync(AuditTrailFilterRequest filter);  
    }
}
