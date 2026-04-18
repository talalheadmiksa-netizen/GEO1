using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Dtos;

public class SurveyorMapDto
{
    public string SurveyorId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public SurveyorStatus Status { get; set; }
    public string VehicleType { get; set; } = "Car";
    public int AssignedCaseCount { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; } 
}
  
public class SurveyorCaseMapDto
{
    public string CaseId { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; } 
    public double DistanceKm { get; set; }
    public int TimeSinceCreatedMin { get; set; }
    public string? Status { get; set; }
    public int Priority { get; set; }
    public int EtaMinutes { get; set; } 
}


public class ReassignmentCandidateDto
{
    public string SurveyorId { get; set; } = string.Empty;
    public int ActiveCasesCount { get; set; }
    public double DistanceToCaseKm { get; set; }
    public string Status { get; set; } = string.Empty;
}



public class CaseMapDto
{
    public string CaseId { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public string CaseType { get; set; } = "Normal";
    public CaseStatus Status { get; set; }
    public string? AssignedSurveyorId { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
     
    public int MinutesSinceCreated { get; set; }
    public string ColorCode { get; set; } = string.Empty;// Green / Yellow / Red
}

public class CaseDetailsDto
{
    public string CaseId { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public string AssignedSurveyor { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int EstimatedResponseTimeMin { get; set; }
}