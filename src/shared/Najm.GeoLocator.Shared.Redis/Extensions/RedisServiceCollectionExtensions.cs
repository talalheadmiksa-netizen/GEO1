using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Najm.GeoLocator.Shared.Configuration.Options;
using Najm.GeoLocator.Shared.Redis.Repositories;

namespace Najm.GeoLocator.Shared.Redis.Extensions;

public static class RedisServiceCollectionExtensions
{
    public static IServiceCollection AddGeoLocatorRedis(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<RedisOptions>(options => configuration.GetSection("Redis").Bind(options));
        services.AddSingleton<IRedisConnectionFactory, RedisConnectionFactory>();
        services.AddSingleton<SurveyorCacheRepository>();
        services.AddSingleton<CaseCacheRepository>();
        services.AddSingleton<DashboardMetricsCacheRepository>();
        return services;
    }
}
