using Microsoft.Extensions.Options;
using StackExchange.Redis;
using Najm.GeoLocator.Shared.Configuration.Options;

namespace Najm.GeoLocator.Shared.Redis;

public class RedisConnectionFactory(IOptions<RedisOptions> options) : IRedisConnectionFactory
{
    private readonly Lazy<IConnectionMultiplexer> _connection = new(() => ConnectionMultiplexer.Connect(options.Value.ConnectionString));

    public IConnectionMultiplexer GetConnection() => _connection.Value;
    public IDatabase GetDatabase() => _connection.Value.GetDatabase();
}
