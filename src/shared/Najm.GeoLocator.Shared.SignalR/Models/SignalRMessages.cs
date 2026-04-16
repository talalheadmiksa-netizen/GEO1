namespace Najm.GeoLocator.Shared.SignalR.Models;

public class MapSignalRMessage
{
    public string MessageType { get; set; } = string.Empty;
    public object Payload { get; set; } = default!;
}

public class DashboardSignalRMessage
{
    public string MessageType { get; set; } = "DashboardMetricsUpdated";
    public object Payload { get; set; } = default!;
}
