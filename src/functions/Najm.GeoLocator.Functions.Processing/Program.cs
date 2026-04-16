using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.Domain.Services;
using Najm.GeoLocator.Shared.EventHub.Extensions;
using Najm.GeoLocator.Shared.Redis.Extensions;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        services.AddGeoLocatorData(context.Configuration);
        services.AddGeoLocatorRedis(context.Configuration);
        services.AddGeoLocatorEventHub(context.Configuration);
        services.AddSingleton<SurveyorArrivalDetector>();
    })
    .Build();

await host.RunAsync();
