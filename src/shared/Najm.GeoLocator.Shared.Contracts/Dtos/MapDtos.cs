using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Dtos;

public class SurveyorMapDto
{
    public string SurveyorId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Status { get; set; }
    public string VehicleType { get; set; } = "Car";
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int AssignedCaseCount { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; } 
}
  
public class SurveyorCaseMapDto
{
    public string CaseId { get; set; } = string.Empty;
    public int Status { get; set; } 
    public double Latitude { get; set; }
    public double Longitude { get; set; } 
    public int EtaMinutes { get; set; } 
    public double DistanceFromSurveyorKm { get; set; }
    public int Priority { get; set; }
}


public class ReassignmentCandidateDto
{
    public string SurveyorId { get; set; } = string.Empty;
    public string SurveyorName { get; set; } = string.Empty;
    public int ActiveCasesCount { get; set; }
    public double DistanceToCaseKm { get; set; }
    public int Status { get; set; }
}



public class CaseMapDto
{
    public string Id { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public string CaseType { get; set; } = "Normal";
    public int Status { get; set; }
    public string AssignedSurveyorId { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public DateTime RegistrationDateTime { get; set; }
    public int EtaMinutes { get; set; } 
}

public class CaseDetailsDto
{
    public string Id { get; set; } = string.Empty;
    public string CaseNumber { get; set; } = string.Empty;
    public int Status { get; set; } 
    public DateTime CreatedAt { get; set; }
    public string AssignedSurveyor { get; set; } = string.Empty;
    public string AssignedSurveyorId { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public int EtaMinutes { get; set; }
}