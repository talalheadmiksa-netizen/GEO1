using System.Collections.Concurrent;

namespace Najm.GeoLocator.StreamingApi.Services;

public class SimulatorControlConnectionTracker
{
    private readonly ConcurrentDictionary<string, byte> _connections = new();

    public int ConnectedCount => _connections.Count;

    public void Add(string connectionId)
    {
        _connections.TryAdd(connectionId, 0);
    }

    public void Remove(string connectionId)
    {
        _connections.TryRemove(connectionId, out _);
    }
}
