using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Data.Entities;

namespace Najm.GeoLocator.Shared.Data.Extensions
{
    public static class MapperExtension
    {
        public static CaseMapDto ToCaseMapDto(this CaseEntity entity,
            string assignedSurveyorName = "",
            string cityNameAr = "", string cityNameEn = "",
            string zoneNameAr = "", string zoneNameEn = "",
            string subZoneNameAr = "", string subZoneNameEn = "")
        {
            return new CaseMapDto
            {
                Id = entity.Id,
                CaseNumber = entity.CaseNumber,
                CaseType = (int)entity.CaseType,
                Status = (int)entity.Status,
                AssignedSurveyorId = entity.AssignedSurveyorId!,
                AssignedSurveyorName = assignedSurveyorName,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                RegistrationTimeUtc = entity.CreatedTimeUtc,
                AssignmentTimeUtc = entity.AssignmentTimeUtc,
                ArrivalTimeUtc = entity.ArrivalTimeUtc,
                ClosedTimeUtc = entity.ClosedTimeUtc,
                CityId = entity.CityId,
                CityNameAr = cityNameAr,
                CityNameEn = cityNameEn,
                ZoneId = entity.ZoneId,
                ZoneNameAr = zoneNameAr,
                ZoneNameEn = zoneNameEn,
                SubzoneId = entity.SubzoneId,
                SubZoneNameAr = subZoneNameAr,
                SubZoneNameEn = subZoneNameEn,
                EtaMinutes = entity.AssignmentTimeUtc != null ? 
                     EF.Functions.DateDiffMinute(entity.CreatedTimeUtc, entity.AssignmentTimeUtc.Value) : 0,
            };

        }

        public static CaseEntity  ToCaseEntity(this CaseMapDto caseDto)
        {
            return new CaseEntity
            {
                Id = caseDto.Id,
                CaseNumber = caseDto.CaseNumber,
                CaseType = (CaseType)caseDto.CaseType,
                Status = (CaseStatus)caseDto.Status,
                AssignedSurveyorId = caseDto.AssignedSurveyorId!, 
                Latitude = caseDto.Latitude,
                Longitude = caseDto.Longitude,
                CreatedTimeUtc = caseDto.RegistrationTimeUtc,
                AssignmentTimeUtc = caseDto.AssignmentTimeUtc,
                ArrivalTimeUtc = caseDto.ArrivalTimeUtc,
                ClosedTimeUtc = caseDto.ClosedTimeUtc,
                CityId = caseDto.CityId, 
                ZoneId = caseDto.ZoneId, 
                SubzoneId = caseDto.SubzoneId
            };

        }
    
    
    
    
    
    
    }
}
