using Najm.GeoLocator.Shared.Data.Security;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class GeoLocatorAuthorizationExampleEndpoints
{
    public static IEndpointRouteBuilder MapGeoLocatorAuthorizationExampleEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/geolocator-auth-example")
            .WithTags("GeoLocator Authorization Example");

        group.MapGet("/view-data", () => Results.Ok(new { message = "Admin and ViewUser can access view data." }))
            .RequireAuthorization(policy => policy.RequireRole(AppRoles.Admin, AppRoles.ViewUser));

        group.MapPost("/reassign-case", () => Results.Ok(new { message = "Only Admin can reassign cases." }))
            .RequireAuthorization(policy => policy.RequireRole(AppRoles.Admin));

        return app;
    }
}
