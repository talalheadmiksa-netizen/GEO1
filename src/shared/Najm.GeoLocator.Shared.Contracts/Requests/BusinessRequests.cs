using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Requests;

public class CreateCaseRequest
{
    public string CaseNumber { get; set; } = string.Empty;
    public string CaseType { get; set; } = "Normal";
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
}

public class CreateSurveyorRequest
{
    public string SurveyorId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string VehicleType { get; set; } = "Car";
    public SurveyorStatus Status { get; set; } = SurveyorStatus.Active;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
}

public class AssignCaseRequest
{
    public string CaseId { get; set; } = string.Empty;
    public string SurveyorId { get; set; } = string.Empty;
}

public class ReassignCaseRequest
{
    public string CaseId { get; set; } = string.Empty;
    public string NewSurveyorId { get; set; } = string.Empty;
    public string? ReasonCode { get; set; }
}

public class FilterStateRequest
{
    public int? CityId { get; set; }
    public int? ZoneId { get; set; }
    public int? SubzoneId { get; set; }
    public string? CaseType { get; set; }
}
