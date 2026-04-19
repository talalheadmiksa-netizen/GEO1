using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Data.Entities.Location;

namespace Najm.GeoLocator.Shared.Data.Entities;

public class SurveyorEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public SurveyorStatus Status { get; set; } = SurveyorStatus.Active;
    public VehicleType VehicleType { get; set; } = VehicleType.Car;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public DateTime LastLocationUpdateUtc { get; set; } = DateTime.UtcNow;
    public int CityId { get; set; }
    public int ZoneId { get; set; }
    public int SubzoneId { get; set; }


    public virtual ICollection<CaseEntity>? Cases { get; set; }
    public virtual City? City { get; set; }
    public virtual Zone? Zone { get; set; }
    public virtual Subzone? Subzone { get; set; } 
}
