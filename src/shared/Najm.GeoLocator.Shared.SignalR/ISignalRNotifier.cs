namespace Najm.GeoLocator.Shared.SignalR;

public interface ISignalRNotifier
{
    Task BroadcastToMapAsync(object payload,string messageType, CancellationToken cancellationToken = default);
    Task BroadcastToDashboardAsync(object payload, string messageType, CancellationToken cancellationToken = default);
}
