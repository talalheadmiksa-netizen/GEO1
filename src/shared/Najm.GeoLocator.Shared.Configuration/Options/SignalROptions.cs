namespace Najm.GeoLocator.Shared.Configuration.Options;

public class SignalROptions
{
    public string ConnectionString { get; set; } = string.Empty;
    public string HubName { get; set; } = "geolocator";
}
