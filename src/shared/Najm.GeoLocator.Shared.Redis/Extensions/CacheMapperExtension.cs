using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis.Extensions;

public static class CacheMapperExtension
{
    public static CaseMapDto ToCaseMapDto(this HashEntry[] values)
    {
        int ETA = 0;
        int ArrivalETA = 0;

        DateTime? AssignmentTimeUtc = !string.IsNullOrEmpty(values.FirstOrDefault(e => e.Name == "AssignmentTimeUtc").Value!) ? DateTime.Parse(values.FirstOrDefault(e => e.Name == "AssignmentTimeUtc").Value) : null;
        DateTime? RegistrationTimeUtc = !string.IsNullOrEmpty(values.FirstOrDefault(e => e.Name == "RegistrationTimeUtc").Value!) ? DateTime.Parse(values.FirstOrDefault(e => e.Name == "RegistrationTimeUtc").Value) : null;
        DateTime? ArrivalTimeUtc = !string.IsNullOrEmpty(values.FirstOrDefault(e => e.Name == "ArrivalTimeUtc").Value!) ? DateTime.Parse(values.FirstOrDefault(e => e.Name == "ArrivalTimeUtc").Value) : null;

        if (AssignmentTimeUtc.HasValue && RegistrationTimeUtc.HasValue)
            ETA = (int)Math.Abs(Math.Round((AssignmentTimeUtc.Value - RegistrationTimeUtc.Value).TotalMinutes, 1));
        if (ArrivalTimeUtc.HasValue && AssignmentTimeUtc.HasValue)
            ArrivalETA = (int)Math.Abs(Math.Round((ArrivalTimeUtc.Value - AssignmentTimeUtc.Value).TotalMinutes, 1));

        return new CaseMapDto
        {
            Id = values.FirstOrDefault(x => x.Name == "CaseId").Value!,
            CaseNumber = values.FirstOrDefault(x => x.Name == "CaseNumber").Value!,
            CaseType = (int)values.FirstOrDefault(x => x.Name == "CaseType").Value!,
            Status = (int)values.FirstOrDefault(x => x.Name == "Status").Value,
            AssignedSurveyorId = values.FirstOrDefault(x => x.Name == "AssignedSurveyorId").Value!,
            AssignedSurveyorName = values.FirstOrDefault(x => x.Name == "AssignedSurveyorName").Value!,
            Latitude = (double)values.FirstOrDefault(x => x.Name == "Latitude").Value,
            Longitude = (double)values.FirstOrDefault(x => x.Name == "Longitude").Value,
            CityId = (int)values.FirstOrDefault(x => x.Name == "CityId").Value,
            CityNameAr = values.FirstOrDefault(x => x.Name == "CityNameAr").Value!,
            CityNameEn = values.FirstOrDefault(x => x.Name == "CityNameEn").Value!,
            ZoneId = (int)values.FirstOrDefault(x => x.Name == "ZoneId").Value,
            ZoneNameAr = values.FirstOrDefault(x => x.Name == "ZoneNameAr").Value!,
            ZoneNameEn = values.FirstOrDefault(x => x.Name == "ZoneNameEn").Value!,
            SubzoneId = (int)values.FirstOrDefault(x => x.Name == "SubzoneId").Value,
            SubZoneNameAr = values.FirstOrDefault(x => x.Name == "SubZoneNameAr").Value!,
            SubZoneNameEn = values.FirstOrDefault(x => x.Name == "SubZoneNameEn").Value!,

            RegistrationTimeUtc = DateTime.Parse(values.FirstOrDefault(e => e.Name == "RegistrationTimeUtc").Value!, null, System.Globalization.DateTimeStyles.RoundtripKind),
            AssignmentTimeUtc = DateTime.TryParse(values.FirstOrDefault(e => e.Name == "AssignmentTimeUtc").Value, null, System.Globalization.DateTimeStyles.RoundtripKind, out var res) ? res : null,
            ArrivalTimeUtc = DateTime.TryParse(values.FirstOrDefault(e => e.Name == "ArrivalTimeUtc").Value, null, System.Globalization.DateTimeStyles.RoundtripKind, out var arrivalTime) ? arrivalTime : null,
            ClosedTimeUtc = DateTime.TryParse(values.FirstOrDefault(e => e.Name == "ClosedTimeUtc").Value, null, System.Globalization.DateTimeStyles.RoundtripKind, out var closedTime) ? closedTime : null,
            EtaMinutes = ETA,
            ETAArrivalTime = ArrivalETA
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
            new("AssignedSurveyor", caseDto.AssignedSurveyorName ?? string.Empty),
            new("Latitude", caseDto.Latitude),
            new("Longitude", caseDto.Longitude),
            new("CityId", caseDto.CityId),
            new("CityNameAr", caseDto.CityNameAr ?? string.Empty),
            new("CityNameEn", caseDto.CityNameEn ?? string.Empty),
            new("ZoneId", caseDto.ZoneId),
            new("ZoneNameAr", caseDto.ZoneNameAr ?? string.Empty),
            new("ZoneNameEn", caseDto.ZoneNameEn ?? string.Empty),
            new("SubzoneId", caseDto.SubzoneId),
            new("SubZoneNameAr", caseDto.SubZoneNameAr ?? string.Empty),
            new("SubZoneNameEn", caseDto.SubZoneNameEn ?? string.Empty),
            new("RegistrationTimeUtc", caseDto.RegistrationTimeUtc.ToUniversalTime().ToString("O")),
            new("AssignmentTimeUtc", caseDto.AssignmentTimeUtc?.ToUniversalTime().ToString("O") ?? string.Empty),
            new("ArrivalTimeUtc", caseDto.ArrivalTimeUtc?.ToUniversalTime().ToString("O") ?? string.Empty),
            new("ClosedTimeUtc", caseDto.ClosedTimeUtc?.ToUniversalTime().ToString("O") ?? string.Empty)
        };
    }



    public static SurveyorMapDto ToSurveyorMapDto(this HashEntry[] values, Dictionary<string, long>? casesCountPerSurveyorIds = null)
    {
        var surveyorId = values.FirstOrDefault(x => x.Name == "SurveyorId").Value;
        return new SurveyorMapDto
        {
            Id = surveyorId!,
            Name = values.FirstOrDefault(x => x.Name == "Name").Value!,
            Status = (int)values.FirstOrDefault(x => x.Name == "Status").Value,
            VehicleType = (int)values.FirstOrDefault(x => x.Name == "VehicleType").Value!,
            Latitude = (double)values.FirstOrDefault(x => x.Name == "Latitude").Value,
            Longitude = (double)values.FirstOrDefault(x => x.Name == "Longitude").Value,
            CityId = (int)values.FirstOrDefault(x => x.Name == "CityId").Value,
            CityNameAr = values.FirstOrDefault(x => x.Name == "CityNameAr").Value!,
            CityNameEn = values.FirstOrDefault(x => x.Name == "CityNameEn").Value!,
            ZoneId = (int)values.FirstOrDefault(x => x.Name == "ZoneId").Value,
            ZoneNameAr = values.FirstOrDefault(x => x.Name == "ZoneNameAr").Value!,
            ZoneNameEn = values.FirstOrDefault(x => x.Name == "ZoneNameEn").Value!,
            SubzoneId = (int)values.FirstOrDefault(x => x.Name == "SubzoneId").Value,
            SubZoneNameAr = values.FirstOrDefault(x => x.Name == "SubZoneNameAr").Value!,
            SubZoneNameEn = values.FirstOrDefault(x => x.Name == "SubZoneNameEn").Value!,
            LastLocationUpdateUtc = DateTime.TryParse(values.FirstOrDefault(e => e.Name == "AssignmentTimeUtc").Value, null, System.Globalization.DateTimeStyles.RoundtripKind, out var res) ? res : null,
            AssignedCaseCount = (int)(casesCountPerSurveyorIds?.GetValueOrDefault(surveyorId!) ?? 0),
        };
    }

    public static HashEntry[] ToRedisHashEntry(this SurveyorMapDto surveyorDto)
    {
        return new HashEntry[]
        {
            new("SurveyorId", surveyorDto.Id),
            new("Name", surveyorDto.Name),
            new("Status", (int)surveyorDto.Status),
            new("VehicleType", surveyorDto.VehicleType),
            //new("AssignedCaseCount", surveyorDto.AssignedCaseCount),
            new("Latitude", surveyorDto.Latitude),
            new("Longitude", surveyorDto.Longitude),
            new("CityId", surveyorDto.CityId),
            new("CityNameAr", surveyorDto.CityNameAr ?? string.Empty),
            new("CityNameEn", surveyorDto.CityNameEn ?? string.Empty),
            new("ZoneId", surveyorDto.ZoneId),
            new("ZoneNameAr", surveyorDto.ZoneNameAr ?? string.Empty),
            new("ZoneNameEn", surveyorDto.ZoneNameEn ?? string.Empty),
            new("SubzoneId", surveyorDto.SubzoneId),
            new("SubZoneNameAr", surveyorDto.SubZoneNameAr ?? string.Empty),
            new("SubZoneNameEn", surveyorDto.SubZoneNameEn ?? string.Empty),
            new("LastLocationUpdateUtc", surveyorDto?.LastLocationUpdateUtc != null ?
                        surveyorDto?.LastLocationUpdateUtc?.ToUniversalTime().ToString("O"): DateTime.UtcNow.ToUniversalTime().ToString("O"))
        };
    }
}