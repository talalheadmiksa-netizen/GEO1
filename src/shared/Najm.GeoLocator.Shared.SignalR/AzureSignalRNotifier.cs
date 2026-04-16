using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.Azure.SignalR.Management;
using Najm.GeoLocator.Shared.Configuration.Options;
using Najm.GeoLocator.Shared.Core.Constants;
using Najm.GeoLocator.Shared.SignalR.Models;

namespace Najm.GeoLocator.Shared.SignalR;

/// <summary>
/// Shared SignalR abstraction used by Azure Functions notification layer.
/// </summary>
public class AzureSignalRNotifier(
    IOptions<SignalROptions> options,
    ILogger<AzureSignalRNotifier> logger) : ISignalRNotifier, IAsyncDisposable
{
    private readonly ServiceManager _manager = newBuilder(options.Value.ConnectionString).BuildServiceManager();
    private IServiceHubContext? _hubContext;

    private static ServiceManagerBuilder newBuilder(string connectionString) => new ServiceManagerBuilder().WithOptions(o => o.ConnectionString = connectionString);

    private async Task<IServiceHubContext> GetHubContextAsync(CancellationToken cancellationToken = default)
    {
        _hubContext ??= await _manager.CreateHubContextAsync("geolocator", cancellationToken);
        return _hubContext;
    }

    public async Task BroadcastToMapAsync(object payload, CancellationToken cancellationToken = default)
    {
        var hub = await GetHubContextAsync(cancellationToken);
        logger.LogInformation("Sending map update to SignalR.");
        await hub.Clients.Group(SignalRGroups.SignalRGroupMap).SendCoreAsync("mapUpdate", [new MapSignalRMessage
        {
            MessageType = SignalRMessageType.SurveyorLocation,
            Payload = payload
        }], cancellationToken);
    }

    public async Task BroadcastToDashboardAsync(object payload, CancellationToken cancellationToken = default)
    {
        var hub = await GetHubContextAsync(cancellationToken);
        logger.LogInformation("Sending dashboard update to SignalR.");
        await hub.Clients.Group(SignalRGroups.SignalRGroupDashboard).SendCoreAsync("dashboardUpdate", [new DashboardSignalRMessage
        { 
            MessageType = SignalRMessageType.DashboardMetrics,
            Payload = payload
        }], cancellationToken);
    }

    public async ValueTask DisposeAsync()
    {
        if (_hubContext is not null)
        {
            await _hubContext.DisposeAsync();
        }

        _manager.Dispose();
    }
}
