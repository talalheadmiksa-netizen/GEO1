namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class LookupEndpoints
{
    public static IEndpointRouteBuilder MapLookupEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/lookups/cities", () => Results.Ok(new[]
        {
            new { CityId = 1, Name = "Amman" },
            new { CityId = 2, Name = "Irbid" },
            new { CityId = 3, Name = "Riyadh" }
        })).WithTags("Lookups");

        return app;
    }
}
