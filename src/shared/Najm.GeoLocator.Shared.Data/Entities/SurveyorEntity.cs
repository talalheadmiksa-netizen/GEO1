using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Data.Entities;

public class SurveyorEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public SurveyorStatus Status { get; set; } = SurveyorStatus.Active;
    public string VehicleType { get; set; } = "Car";
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public DateTime LastLocationUpdateUtc { get; set; } = DateTime.UtcNow;
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }
    public virtual ICollection<CaseEntity>? Cases { get; set; }
}
