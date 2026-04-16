using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Najm.GeoLocator.Shared.Configuration.Options;

namespace Najm.GeoLocator.Shared.SignalR.Extensions;

public static class SignalRServiceCollectionExtensions
{
    public static IServiceCollection AddGeoLocatorSignalR(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<SignalROptions>(configuration.GetSection("SignalR"));
        services.AddSingleton<ISignalRNotifier, AzureSignalRNotifier>();
        return services;
    }
}
