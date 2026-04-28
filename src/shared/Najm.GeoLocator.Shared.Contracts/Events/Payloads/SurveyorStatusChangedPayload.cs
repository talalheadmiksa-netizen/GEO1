using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Events.Payloads;

public class SurveyorStatusChangedPayload
{
    public string SurveyorId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
   // public SurveyorStatus PreviousStatus { get; set; }
    public SurveyorStatus NewStatus { get; set; }
    public VehicleType VehicleType { get; set; } = VehicleType.Car;
    public int AssignedCaseCount { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int SubzoneId { get; set; }
    public string? ReasonCode { get; set; }
    public string? ReasonText { get; set; }
    public string? NewCaseNumber { get; set; }
}
