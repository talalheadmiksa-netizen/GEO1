using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis;

public interface IRedisConnectionFactory
{
    IConnectionMultiplexer GetConnection();
    IDatabase GetDatabase();
}
