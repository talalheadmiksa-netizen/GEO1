namespace Najm.GeoLocator.Shared.Data.Entities.Location;

public class Zone
{
    public int Id { get; set; }
    public string? ArabicName { get; set; }
    public string? EnglishName { get; set; }
    public int CityId { get; set; }
    public bool IsActive { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }

    public City City { get; set; }
    public virtual ICollection<Subzone> Subzones { get; set; }
}
