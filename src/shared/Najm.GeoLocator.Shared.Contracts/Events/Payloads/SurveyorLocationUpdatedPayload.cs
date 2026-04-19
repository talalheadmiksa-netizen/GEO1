using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Events.Payloads;

public class SurveyorLocationUpdatedPayload
{
    public string SurveyorId { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public double? Heading { get; set; }
    public double? Speed { get; set; }
    public int? AccuracyMeters { get; set; }
    public DateTime LocationTimestampUtc { get; set; } = DateTime.UtcNow;
    public SurveyorStatus Status { get; set; } = SurveyorStatus.Active;
    public VehicleType VehicleType { get; set; } = VehicleType.Car;
    public int AssignedCaseCount { get; set; }
    public string? CurrentCaseId { get; set; }
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public string? DeviceId { get; set; }
}
