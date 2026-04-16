using Microsoft.Extensions.Hosting;
using Najm.GeoLocator.Shared.Data.Extensions;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        services.AddGeoLocatorData(context.Configuration);
    })
    .Build();

await host.RunAsync();
