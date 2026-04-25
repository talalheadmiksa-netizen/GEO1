using Najm.GeoLocator.Shared.Service.Model;

public interface ICaseSyncService
{
    Task<CaseSyncResult> SyncAsync(CancellationToken cancellationToken);
}