using Microsoft.Extensions.Hosting;
using Najm.GeoLocator.Shared.Configuration.Options;
using Najm.GeoLocator.Shared.SignalR.Extensions;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        services.AddGeoLocatorSignalR(context.Configuration);
    })
    .Build();

await host.RunAsync();
