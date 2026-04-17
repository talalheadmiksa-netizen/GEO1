using Najm.GeoLocator.BusinessApi.Interfaces.Address;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class LookupLocationEndpoints
{
    public static IEndpointRouteBuilder MapLookupLocationEndpoints(this IEndpointRouteBuilder app)
    {

        app.MapGet("/api/location/cities", async (ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetCitiesAsync();
            return Results.Ok(data);
        }).WithTags("Location");
         
        app.MapGet("/api/location/zones", async (ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetZonesAsync();
            return Results.Ok(data);
        }).WithTags("Location");

        app.MapGet("/api/location/subzones", async (ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetSubzonesAsync();
            return Results.Ok(data);
        }).WithTags("Location");

        app.MapGet("/api/location/zones/{cityId:int}", async (int cityId, ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetZonesByCityIdAsync(cityId);
            return Results.Ok(data);
        }).WithTags("Location");

        app.MapGet("/api/location/subzones/{zoneId:int}", async (int zoneId, ILookupLocationService service, CancellationToken ct) =>
        {
            var data = await service.GetSubzonesByZoneIdAsync(zoneId);
            return Results.Ok(data);
        }).WithTags("Location");

        return app;
    }
}