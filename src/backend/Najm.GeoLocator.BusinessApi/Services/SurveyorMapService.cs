using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.BusinessApi.Interfaces;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.EventHub;

namespace Najm.GeoLocator.BusinessApi.Services
{
    public class SurveyorMapService(
                    GeoLocatorDbContext dbContext,
                    EventHubNames hubNames,
                    IEventPublisher eventPublisher,
                    ILogger<CaseCommandService> logger) : ISurveyorMapService
    {
   

        public async Task<List<SurveyorMapDto>> GetSurveyorsOnMapAsync()
        {
            return await dbContext.Surveyors
                .Select(s => new SurveyorMapDto
                {
                    SurveyorId = s.Id,
                    Name = s.Name,
                    Latitude = s.Latitude,
                    Longitude = s.Longitude,
                    Status = s.Status,
                    AssignedCaseCount = s.Cases.Count(c => c.Status != CaseStatus.Arrived)
                })
                .ToListAsync();
        }

        public async Task<List<SurveyorCaseMapDto>> GetSurveyorCasesAsync(string surveyorId)
        {
            return await dbContext.Cases
                .Where(c => c.SurveyorId == surveyorId)
                .Select(c => new SurveyorCaseMapDto
                {
                    CaseId = c.Id,
                    Latitude = c.Latitude,
                    Longitude = c.Longitude,
                    Status = c.Status.ToString(),
                    DistanceKm = 0, // calculate via service
                    TimeSinceCreatedMin = EF.Functions.DateDiffMinute(c.CreatedTimeUtc, DateTime.UtcNow),
                    //Priority = c.Priority,
                    EtaMinutes = 0 // route service later
                })
                .ToListAsync();
        }

        public async Task<List<ReassignmentCandidateDto>> GetAvailableSurveyorsForReassignmentAsync(string caseId)
        {
            var targetCase = await dbContext.Cases.FindAsync(caseId);

            return await dbContext.Surveyors
                .Where(s => s.Status == SurveyorStatus.Active)
                .Select(s => new ReassignmentCandidateDto
                {
                    SurveyorId = s.Id,
                    ActiveCasesCount = s.Cases.Count(c => c.Status != CaseStatus.Arrived),
                    DistanceToCaseKm = 0, // geo service later
                    Status = s.Status.ToString()
                })
                .OrderBy(x => x.DistanceToCaseKm)
                .ThenBy(x => x.ActiveCasesCount)
                .ToListAsync();
        }

        public async Task<bool> ReassignCaseAsync(string caseId, string newSurveyorId)
        {
            var caseEntity = await dbContext.Cases.FindAsync(caseId);

            if (caseEntity.Status == CaseStatus.Arrived)
                return false;

            caseEntity.SurveyorId = newSurveyorId;

            //dbContext.ReassignmentLogs.Add(new ReassignmentLog
            //{
            //    CaseId = caseId,
            //    FromSurveyorId = caseEntity.SurveyorId,
            //    ToSurveyorId = newSurveyorId,
            //    ReassignedAt = DateTime.UtcNow
            //});

            await dbContext.SaveChangesAsync();
            return true;
        }
         
    }
}
