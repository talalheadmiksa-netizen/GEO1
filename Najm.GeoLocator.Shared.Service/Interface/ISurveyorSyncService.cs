using Najm.GeoLocator.Shared.Service.Model;

public interface ISurveyorSyncService
{
    Task<SurveyorSyncResult> SyncAsync(CancellationToken cancellationToken);
}