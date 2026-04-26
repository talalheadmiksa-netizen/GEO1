using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Requests;

public class CreateCaseRequest
{
    public string CaseNumber { get; set; } = string.Empty;
    public int Status { get; set; } = (int)CaseStatus.Registered;
    public int CaseType { get; set; } = (int)Enums.CaseType.Normal;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
}

public class UpdateCaseRequest : CreateCaseRequest
{
    public string Id { get; set; } = string.Empty;
}

public class CreateSurveyorRequest
{ 
    public string Name { get; set; } = string.Empty;
    public int VehicleType { get; set; } = (int)Enums.VehicleType.Car;
    public int Status { get; set; } = (int)SurveyorStatus.Active;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
}

public class UpdateSurveyorRequest : CreateSurveyorRequest
{
    public string Id { get; set; } = string.Empty;
}

public class AssignCaseRequest
{
    public string CaseId { get; set; } = string.Empty;
    public string SurveyorId { get; set; } = string.Empty;
    public string? ReasonCode { get; set; }
}

public class FilterStateRequest
{
    public int? CityId { get; set; }
    public int? ZoneId { get; set; }
    public int? SubzoneId { get; set; }
    public int? CaseType { get; set; }
}
