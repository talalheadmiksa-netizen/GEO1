using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Implementation;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class MapEndpoints
{
    public static IEndpointRouteBuilder MapMapEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/map",
            async (
                int? cityId,
                int? zoneId,
                int? subzoneId,
                int? caseType,
                MapQueryService service,
                CancellationToken ct) =>
            {
                var data = await service.GetMapStateAsync(new FilterStateRequest
                {
                    CityId = cityId,
                    ZoneId = zoneId,
                    SubzoneId = subzoneId,
                    CaseType = caseType
                }, ct);

                return Results.Ok(data);
            })
            .WithTags("Map")
            .Produces<object>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        return app;
    }
}
