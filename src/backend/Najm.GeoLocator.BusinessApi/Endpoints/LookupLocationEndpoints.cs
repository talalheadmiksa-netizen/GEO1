using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class LookupLocationEndpoints
{
    public static IEndpointRouteBuilder MapLookupLocationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/location")
            .WithTags("Location")
            .RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapGet("/cities", async (ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetCitiesAsync();
            return Results.Ok(data);
        });

        group.MapGet("/zones", async (ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetZonesAsync();
            return Results.Ok(data);
        });

        group.MapGet("/subzones", async (ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetSubzonesAsync();
            return Results.Ok(data);
        });

        group.MapGet("/zones/{cityId:int}", async (int cityId, ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetZonesByCityIdAsync(cityId);
            return Results.Ok(data);
        });

        group.MapGet("/subzones/{zoneId:int}", async (int zoneId, ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetSubzonesByZoneIdAsync(zoneId);
            return Results.Ok(data);
        });

        return app;
    }
}