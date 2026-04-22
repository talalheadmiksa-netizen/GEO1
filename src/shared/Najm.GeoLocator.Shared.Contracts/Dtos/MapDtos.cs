using Najm.GeoLocator.Shared.Core.Results;

namespace Najm.GeoLocator.Shared.Contracts.Dtos;

public class SurveyorFilterRequest : PaginationRequest
{
    public string? Search { get; set; }
    public int? Status { get; set; }
    public int? VehicleType { get; set; }
    public int? CityId { get; set; }
    public int? ZoneId { get; set; }
    public int? SubzoneId { get; set; } 
} 

public class SurveyorMapDto
{
    public string SurveyorId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Status { get; set; }
    public int VehicleType { get; set; } 
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int AssignedCaseCount { get; set; }
    public int CityId { get; set; }
    public string CityNameAr { get; set; } = string.Empty;
    public string CityNameEn { get; set; } = string.Empty;
    public int ZoneId { get; set; }
    public string ZoneNameAr { get; set; } = string.Empty;
    public string ZoneNameEn { get; set; } = string.Empty;
    public int SubzoneId { get; set; }
    public string SubZoneNameAr { get; set; } = string.Empty;
    public string SubZoneNameEn { get; set; } = string.Empty;
}
  
public class SurveyorCaseMapDto
{
    public string CaseId { get; set; } = string.Empty;

    public CaseMapDto CaseMap { get; set; }
    public string CaseNumber { get; set; } = string.Empty;
    public int Status { get; set; } 
    public double Latitude { get; set; }
    public double Longitude { get; set; } 
    public int EtaMinutes { get; set; } 
    public double DistanceFromSurveyorKm { get; set; }
    public int Priority { get; set; }
    public DateTime RegistrationTimeUtc { get; set; }
    public DateTime? AssignmentTimeUtc { get; set; }
    public DateTime? ArrivalTimeUtc { get; set; } 
}


public class ReassignmentCandidateDto
{
    public string SurveyorId { get; set; } = string.Empty;
    public string SurveyorName { get; set; } = string.Empty;
    public int ActiveCasesCount { get; set; }
    public double DistanceToCaseKm { get; set; }
    public int Status { get; set; }
}

public class CaseFilterRequest : PaginationRequest
{ 
    public string? CaseNumber { get; set; }
    public int? CaseType { get; set; }
    public int? Status { get; set; }
    public string? AssignedSurveyorId { get; set; } 
    public int? CityId { get; set; } 
    public int? ZoneId { get; set; } 
    public int? SubzoneId { get; set; }
    public DateTime? FromDateUtc { get; set; }
    public DateTime? ToDateUtc { get; set; }
}

public class CaseMapDto
{
    public string Id { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public int CaseType { get; set; }
    public int Status { get; set; }
    public string AssignedSurveyorId { get; set; } = string.Empty;
    public string AssignedSurveyorName { get; set; } = string.Empty;
    public DateTime? AssignmentTimeUtc { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public string CityNameAr { get; set; } = string.Empty;
    public string CityNameEn { get; set; } = string.Empty;
    public int ZoneId { get; set; }
    public string ZoneNameAr { get; set; } = string.Empty;
    public string ZoneNameEn { get; set; } = string.Empty;
    public int SubzoneId { get; set; }
    public string SubZoneNameAr { get; set; } = string.Empty;
    public string SubZoneNameEn { get; set; } = string.Empty;
    public DateTime RegistrationTimeUtc { get; set; }
    public int EtaMinutes { get; set; } 
}

public class CaseDetailsDto
{
    public string Id { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public int Status { get; set; } 
    public string AssignedSurveyor { get; set; } = string.Empty;
    public string AssignedSurveyorId { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public string CityNameAr { get; set; } = string.Empty;
    public string CityNameEn { get; set; } = string.Empty;
    public int ZoneId { get; set; }
    public string ZoneNameAr { get; set; } = string.Empty;
    public string ZoneNameEn { get; set; } = string.Empty;
    public int SubzoneId { get; set; }
    public string SubZoneNameAr { get; set; } = string.Empty;
    public string SubZoneNameEn { get; set; } = string.Empty;
    public int EtaMinutes { get; set; } 
    public DateTime CreatedTimeUtc { get; set; } 
    public DateTime? AssignmentTimeUtc { get; set; }
    public DateTime? ArrivalTimeUtc { get; set; }
    public DateTime? ClosedTimeUtc { get; set; } 
    public int CaseType { get; set; }
}