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
}
