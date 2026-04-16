using Microsoft.AspNetCore.SignalR;
using Najm.GeoLocator.Shared.Core.Constants;
using System.Security.Cryptography;

namespace Najm.GeoLocator.BusinessApi.Hubs;

/// <summary>
/// UI SignalR hub. Angular connects here to receive real-time map and dashboard updates.
/// </summary>
public class GeoLocatorHub : Hub
{
    public Task JoinGroup(string groupName) => Groups.AddToGroupAsync(Context.ConnectionId, groupName);

    public Task JoinDefaultGroups()
        => Task.WhenAll(
            Groups.AddToGroupAsync(Context.ConnectionId, SignalRGroups.SignalRGroupMap),
            Groups.AddToGroupAsync(Context.ConnectionId, SignalRGroups.SignalRGroupDashboard));

    public override Task OnConnectedAsync()
    {
       
        Console.Write("Connected");

        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        Console.Write("Disconnected");
        return base.OnDisconnectedAsync(exception);
    }
}
