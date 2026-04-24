using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Functions.Metrics.Services;
using Najm.GeoLocator.Shared.Domain.Services;
using Najm.GeoLocator.Shared.Redis.Extensions;
using Najm.GeoLocator.Shared.SignalR.Extensions;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        services.AddGeoLocatorData(context.Configuration);
        services.AddGeoLocatorRedis(context.Configuration);
        services.AddGeoLocatorSignalR(context.Configuration);
        services.AddSingleton<DashboardMetricsCalculator>();
        // Surveyor location sync service used by timer-triggered function
        services.AddScoped<SurveyorLocationSyncService>();
    })
    .Build();

await host.RunAsync();
