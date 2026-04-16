namespace Najm.GeoLocator.Shared.Configuration.Options;

public class RedisOptions
{
    public string ConnectionString { get; set; } = string.Empty;
    public string InstancePrefix { get; set; } = "najm:poc:";
}
