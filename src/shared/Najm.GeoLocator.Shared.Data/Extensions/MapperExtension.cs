using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Data.Entities;
using System.Text.Json;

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
            var ETA = Math.Abs(entity.AssignmentTimeUtc != null ? (int)(entity.AssignmentTimeUtc.Value - entity.CreatedTimeUtc).TotalMinutes : 0);
            var ArrivalETA = Math.Abs(entity.ArrivalTimeUtc != null && entity.AssignmentTimeUtc != null ? (int)(entity.ArrivalTimeUtc.Value - entity.AssignmentTimeUtc.Value).TotalMinutes : 0);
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
                EtaMinutes = ETA,
                ETAArrivalTime = ArrivalETA
            };

        }



        public static CaseEntity ToCaseEntity(this CaseMapDto caseDto)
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

        public static SurveyorEntity ToSurveyorEntity(this SurveyorMapDto surveyorDto)
        {
            return new SurveyorEntity
            {
                Id = surveyorDto.Id,
                Name = surveyorDto.Name,
                Status = (SurveyorStatus)surveyorDto.Status,
                VehicleType = (VehicleType)surveyorDto.VehicleType!,
                Latitude = surveyorDto.Latitude,
                Longitude = surveyorDto.Longitude,
                LastLocationUpdateUtc = surveyorDto.LastLocationUpdateUtc ?? DateTime.UtcNow,
                CityId = surveyorDto.CityId,
                ZoneId = surveyorDto.ZoneId,
                SubzoneId = surveyorDto.SubzoneId
            };
        }

        public static SurveyorMapDto ToSurveyorMapDto(this SurveyorEntity entity, int assignedCaseCount)
        {
            return new SurveyorMapDto
            {
                Id = entity.Id,
                Name = entity.Name,
                Status = (int)entity.Status,
                VehicleType = (int)entity.VehicleType,
                Latitude = entity.Latitude,
                Longitude = entity.Longitude,
                CityId = entity.CityId,
                ZoneId = entity.ZoneId,
                SubzoneId = entity.SubzoneId,
                LastLocationUpdateUtc = entity.LastLocationUpdateUtc,
                AssignedCaseCount = assignedCaseCount,
            };
        }

        public static AuditTrailDto ToAuditTrailDto(this AuditTrailEntity entity)
        {
            object? data = null;
            var json = entity.DataJson;
            if (!string.IsNullOrWhiteSpace(json))
            {
                if (json.TrimStart().StartsWith("\""))
                    json = JsonSerializer.Deserialize<string>(json);

                data = entity.EntityType == AuditEntityType.SurveyorEntity.ToString()
                    ? JsonSerializer.Deserialize<SurveyorMapDto>(json!)
                    : JsonSerializer.Deserialize<CaseMapDto>(json!);
            }

            return new AuditTrailDto
            {
                Id = entity.Id,
                EventType = entity.AuditType,
                EntityId = entity.EntityId,
                EntityType = entity.EntityType,
                PerformedBy = entity.PerformedBy,
                PerformedAtUtc = entity.PerformedAtUtc,
                Description = entity.Description,
                DataJson = data
            };
        }

        public static Dictionary<string, string?> ToCaseDictionary(this CaseMapDto caseDto)
        {
            return new Dictionary<string, string?>
            {
                ["Id"] = caseDto.Id,
                ["CaseNumber"] = caseDto.CaseNumber,
                ["Status"] = caseDto.Status.ToString(),
                ["CaseType"] = caseDto.CaseType.ToString(),
                ["AssignedSurveyorId"] = caseDto.AssignedSurveyorId,
                ["AssignedSurveyorName"] = caseDto.AssignedSurveyorName,
                ["Latitude"] = caseDto.Latitude.ToString(),
                ["Longitude"] = caseDto.Longitude.ToString(),
                ["CityId"] = caseDto.CityId.ToString(),
                ["ZoneId"] = caseDto.ZoneId.ToString(),
                ["SubzoneId"] = caseDto.SubzoneId.ToString(),
                ["RegistrationTimeUtc"] = caseDto.RegistrationTimeUtc.ToString("yyyy-MM-dd HH:mm:ss"),
                ["AssignmentTimeUtc"] = caseDto.AssignmentTimeUtc?.ToString("yyyy-MM-dd HH:mm:ss"),
                ["ArrivalTimeUtc"] = caseDto.ArrivalTimeUtc?.ToString("yyyy-MM-dd HH:mm:ss"),
                ["ClosedTimeUtc"] = caseDto.ClosedTimeUtc?.ToString("yyyy-MM-dd HH:mm:ss"),
                ["EtaMinutes"] = caseDto.EtaMinutes.ToString(),
                ["ETAArrivalTime"] = caseDto.ETAArrivalTime.ToString(),
                ["DistanceFromSurveyorKm"] = caseDto.DistanceFromSurveyorKm.ToString(),
                ["Priority"] = caseDto.Priority.ToString()
            };
        }

        public static Dictionary<string, string?> ToSurveyorDictionary(this SurveyorMapDto surveyorDto)
        {
            return new Dictionary<string, string?>
            {
                ["Id"] = surveyorDto.Id,
                ["Name"] = surveyorDto.Name,
                ["Status"] = surveyorDto.Status.ToString(),
                ["VehicleType"] = surveyorDto.VehicleType.ToString(),
                ["Latitude"] = surveyorDto.Latitude.ToString(),
                ["Longitude"] = surveyorDto.Longitude.ToString(),
                ["CityId"] = surveyorDto.CityId.ToString(),
                ["ZoneId"] = surveyorDto.ZoneId.ToString(),
                ["SubzoneId"] = surveyorDto.SubzoneId.ToString(),
                ["AssignedCaseCount"] = surveyorDto.AssignedCaseCount.ToString(),
                ["LastLocationUpdateUtc"] = surveyorDto.LastLocationUpdateUtc?.ToString("yyyy-MM-dd HH:mm:ss"),
            };
        }

    }
}
