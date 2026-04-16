namespace Najm.GeoLocator.Shared.SignalR;

public interface ISignalRNotifier
{
    Task BroadcastToMapAsync(object payload, CancellationToken cancellationToken = default);
    Task BroadcastToDashboardAsync(object payload, CancellationToken cancellationToken = default);
}
