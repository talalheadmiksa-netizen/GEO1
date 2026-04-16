using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Requests;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class MapEndpoints
{
    public static IEndpointRouteBuilder MapMapEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/map", async (int? cityId, int? zoneId, int? subzoneId, string? caseType, MapQueryService service, CancellationToken ct) =>
        {
            var data = await service.GetMapStateAsync(new FilterStateRequest
            {
                CityId = cityId,
                ZoneId = zoneId,
                SubzoneId = subzoneId,
                CaseType = caseType
            }, ct);
            return Results.Ok(data);
        }).WithTags("Map");

        return app;
    }
}
