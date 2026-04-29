using Microsoft.AspNetCore.SignalR;
using Najm.GeoLocator.StreamingApi.Services;

namespace Najm.GeoLocator.StreamingApi.Hubs;

public class SimulatorControlHub(SimulatorControlConnectionTracker tracker) : Hub
{
    public const string GroupName = "simulator-control";

    public override async Task OnConnectedAsync()
    {
        tracker.Add(Context.ConnectionId);
        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName, Context.ConnectionAborted);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        tracker.Remove(Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }
}
