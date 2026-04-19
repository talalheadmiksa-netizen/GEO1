namespace Najm.GeoLocator.Shared.Data.Entities.Location;

public class City
{
    public int Id { get; set; } 
    public string? ArabicName { get; set; }
    public string? EnglishName { get; set; }
    public string? ShortName { get; set; }
    public int CountryId { get; set; } 
    public bool IsActive { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }

    public virtual ICollection<Zone>? Zones { get; set; }
}
