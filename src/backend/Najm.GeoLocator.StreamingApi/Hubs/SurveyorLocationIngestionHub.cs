using Microsoft.AspNetCore.SignalR;
using Najm.GeoLocator.StreamingApi.Services;

namespace Najm.GeoLocator.StreamingApi.Hubs;

/// <summary>
/// Ingestion hub used by device/client simulators to send surveyor location updates into Event Hubs.
/// This hub is not used for UI push notifications.
/// </summary>
public class SurveyorLocationIngestionHub(StreamingIngestionService service) : Hub
{
    public async Task PublishSurveyorLocation(object payload)
    {
        await service.PublishSurveyorLocationAsync(payload, Context.ConnectionAborted);
    }

    public override Task OnConnectedAsync()
    {

        Console.Write( "WElcome Hemdan");

        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        Console.Write("WElcome Hemdan");
        return base.OnDisconnectedAsync(exception);
    }
}
