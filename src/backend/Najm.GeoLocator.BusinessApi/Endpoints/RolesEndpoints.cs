using Najm.GeoLocator.Shared.Data.Security;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class RolesEndpoints
{
    public static IEndpointRouteBuilder MapRolesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/roles")
            .WithTags("Roles")
            .RequireAuthorization(policy => policy.RequireRole(AppRoles.Admin));

        group.MapGet("/", () => Results.Ok<IReadOnlyList<string>>(new[] { AppRoles.Admin, AppRoles.ViewUser }));

        return app;
    }
}
