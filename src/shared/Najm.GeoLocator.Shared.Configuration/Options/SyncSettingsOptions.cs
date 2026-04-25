namespace Najm.GeoLocator.Shared.Configuration.Options
{
    public class SyncSettingsOptions
    {
        public int BatchSize { get; set; } = 2000;
        public int Parallelism { get; set; } = 3;
    }
}
