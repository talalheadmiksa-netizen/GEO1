namespace Najm.GeoLocator.Shared.Data.Entities.Location;

public class Subzone
{
    public int Id { get; set; } 
    public string? ArabicName { get; set; }
    public string? EnglishName { get; set; }
    public int ZoneId { get; set; }  
    public bool IsActive { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }

    public Zone Zone { get; set; }
}