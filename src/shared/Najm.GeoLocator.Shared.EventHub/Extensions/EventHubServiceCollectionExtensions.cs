using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Najm.GeoLocator.Shared.Configuration.Options;

namespace Najm.GeoLocator.Shared.EventHub.Extensions;

public static class EventHubServiceCollectionExtensions
{
    private const string SectionName = "EventHub";

    public static IServiceCollection AddGeoLocatorEventHub(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);

        services.Configure<EventHubOptions>(options =>
        {
            configuration.GetSection(SectionName).Bind(options);
        });

        services.AddSingleton<EventHubNames>();
        services.AddSingleton<IEventPublisher, EventHubPublisher>();

        return services;
    }
}