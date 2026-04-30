using Najm.GeoLocator.BusinessApi.Dtos;
using Najm.GeoLocator.Shared.Data.Security;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class GeoLocatorAuthorizationExampleEndpoints
{
    public static IEndpointRouteBuilder MapGeoLocatorAuthorizationExampleEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/geolocator-auth-example")
            .WithTags("GeoLocator Authorization Example");

        group.MapGet("/view-data", () => Results.Ok(new ErrorResponse("Admin and ViewUser can access view data.")))
            .Produces<ErrorResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .RequireAuthorization(policy => policy.RequireRole(AppRoles.Admin, AppRoles.ViewUser));

        group.MapPost("/reassign-case", () => Results.Ok(new ErrorResponse("Only Admin can reassign cases.")))
            .Produces<ErrorResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .RequireAuthorization(policy => policy.RequireRole(AppRoles.Admin));

        return app;
    }
}
