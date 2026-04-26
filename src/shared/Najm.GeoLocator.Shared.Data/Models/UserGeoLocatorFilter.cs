namespace Najm.GeoLocator.Shared.Data.Models;

public sealed class UserGeoLocatorFilter
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public int? CityId { get; set; }
    public int? ZoneId { get; set; }
    public int? SubZoneId { get; set; }
    public string? CaseType { get; set; }
    public string? SurveyorStatus { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
