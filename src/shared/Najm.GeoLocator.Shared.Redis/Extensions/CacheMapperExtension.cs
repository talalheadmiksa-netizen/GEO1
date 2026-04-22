using Najm.GeoLocator.Shared.Contracts.Dtos;
using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis.Extensions;

public static class CacheMapperExtension
{

    public static CaseMapDto ToCaseMapDto(this HashEntry[] values)
    {
        return new CaseMapDto
        {
            Id = values.FirstOrDefault(x => x.Name == "CaseId").Value!,
            CaseNumber = values.FirstOrDefault(x => x.Name == "CaseNumber").Value!,
            CaseType = (int)values.FirstOrDefault(x => x.Name == "CaseType").Value!,
            Status = (int)values.FirstOrDefault(x => x.Name == "Status").Value,
            AssignedSurveyorId = values.FirstOrDefault(x => x.Name == "AssignedSurveyorId").Value!,
            Latitude = (double)values.FirstOrDefault(x => x.Name == "Latitude").Value,
            Longitude = (double)values.FirstOrDefault(x => x.Name == "Longitude").Value,
            CityId = (int)values.FirstOrDefault(x => x.Name == "CityId").Value,
            ZoneId = (int)values.FirstOrDefault(x => x.Name == "ZoneId").Value,
            SubzoneId = (int)values.FirstOrDefault(x => x.Name == "SubzoneId").Value
        };
    }

    public static HashEntry[] ToRedisHashEntry(this CaseMapDto caseDto)
    { 
        return new HashEntry[]
        {
            new("CaseId", caseDto.Id),
            new("CaseNumber", caseDto.CaseNumber),
            new("CaseType", caseDto.CaseType),
            new("Status", caseDto.Status),
            new("AssignedSurveyorId", caseDto.AssignedSurveyorId ?? string.Empty),
            new("Latitude", caseDto.Latitude),
            new("Longitude", caseDto.Longitude),
            new("CityId", caseDto.CityId),
            new("ZoneId", caseDto.ZoneId),
            new("SubzoneId", caseDto.SubzoneId),
            new ("RegistrationTimeUtc", caseDto.RegistrationTimeUtc.ToString("O"))
            //new("CityNameAr", caseDto.CityNameAr ?? string.Empty),
            //new("CityNameEn", caseDto.CityNameEn ?? string.Empty), 
            //new("ZoneNameAr", caseDto.ZoneNameAr ?? string.Empty),
            //new("ZoneNameEn", caseDto.ZoneNameEn ?? string.Empty), 
            //new("SubZoneNameAr", caseDto.SubZoneNameAr ?? string.Empty),
            //new("SubZoneNameEn", caseDto.SubZoneNameEn ?? string.Empty), 
            //new("AssignedSurveyor", caseDto.AssignedSurveyor ?? string.Empty), 
            //new("AssignmentTimeUtc", caseDto.AssignmentTimeUtc?.ToString("O") ?? string.Empty),
            //new("ArrivalTimeUtc", caseDto.ArrivalTimeUtc?.ToString("O") ?? string.Empty),
            //new("ClosedTimeUtc", caseDto.ClosedTimeUtc?.ToString("O") ?? string.Empty), 
        }; 
    }
}