using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.EventHub;

namespace Najm.GeoLocator.BusinessApi.Interfaces
{
    public interface ICaseMapService
    {
        Task<List<CaseMapDto>> GetCasesOnMapAsync();
        Task<CaseDetailsDto?> GetCaseDetailsAsync(string caseId);
    }


    public class CaseMapService(
                    GeoLocatorDbContext dbContext,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<CaseCommandService> logger) : ICaseMapService
    { 
        public async Task<List<CaseMapDto>> GetCasesOnMapAsync()
        {
            return await dbContext.Cases
                .Select(c => new CaseMapDto
                {
                    CaseId = c.Id,
                    Latitude = c.Latitude,
                    Longitude = c.Longitude,
                    Status = c.Status,
                    MinutesSinceCreated = EF.Functions.DateDiffMinute(c.CreatedTimeUtc, DateTime.UtcNow),
                    ColorCode =
                        EF.Functions.DateDiffMinute(c.CreatedTimeUtc, DateTime.UtcNow) < 30 ? "Green" :
                        EF.Functions.DateDiffMinute(c.CreatedTimeUtc, DateTime.UtcNow) < 60 ? "Yellow" :
                        "Red"
                })
                .ToListAsync();
        }

        public async Task<CaseDetailsDto?> GetCaseDetailsAsync(string caseId)
        {
            return await dbContext.Cases
                .Where(c => c.Id == caseId)
                .Select(c => new CaseDetailsDto
                {
                    CaseId = c.Id,
                    CreatedAt = c.CreatedTimeUtc,
                    AssignedSurveyor = c.Surveyor.Name,
                    Latitude = c.Latitude,
                    Longitude = c.Longitude,  
                    EstimatedResponseTimeMin = 0 // route service later
                })
                .FirstOrDefaultAsync();
        }
    }
}
