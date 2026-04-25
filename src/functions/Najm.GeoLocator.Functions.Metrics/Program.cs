using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Najm.GeoLocator.Shared.Configuration.Options;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.Domain.Services;
using Najm.GeoLocator.Shared.Redis.Extensions;
using Najm.GeoLocator.Shared.Service.Implementation;
using Najm.GeoLocator.Shared.Service.Interface;
using Najm.GeoLocator.Shared.SignalR.Extensions;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        services.AddGeoLocatorData(context.Configuration);
        services.AddGeoLocatorRedis(context.Configuration);
        services.AddGeoLocatorSignalR(context.Configuration);
        services.AddSingleton<DashboardMetricsCalculator>();
        services.Configure<SyncSettingsOptions>(context.Configuration.GetSection("SyncSettings"));
        services.AddScoped<ISurveyorSyncService, SurveyorSyncService>();
        services.AddScoped<ICaseSyncService, CaseSyncService>();
    })
    .Build();

await host.RunAsync();
