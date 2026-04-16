using Microsoft.AspNetCore.SignalR;
using Najm.GeoLocator.Shared.Core.Constants;

namespace Najm.GeoLocator.BusinessApi.Hubs;

/// <summary>
/// UI SignalR hub. Angular connects here to receive real-time map and dashboard updates.
/// </summary>
public class GeoLocatorHub : Hub
{
    public Task JoinGroup(string groupName) => Groups.AddToGroupAsync(Context.ConnectionId, groupName);

    public Task JoinDefaultGroups()
        => Task.WhenAll(
            Groups.AddToGroupAsync(Context.ConnectionId, SystemConstants.SignalRGroupMap),
            Groups.AddToGroupAsync(Context.ConnectionId, SystemConstants.SignalRGroupDashboard));
}
