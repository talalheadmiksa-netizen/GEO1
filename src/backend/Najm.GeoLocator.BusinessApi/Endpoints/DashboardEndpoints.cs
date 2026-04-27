using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Implementation;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class DashboardEndpoints
{
    public static IEndpointRouteBuilder MapDashboardEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/dashboard/metrics",
            async (DashboardQueryService service, CancellationToken ct) =>
            {
                var data = await service.GetDashboardMetricsAsync(ct);
                return Results.Ok(data);
            })
            .WithTags("Dashboard")
            .RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        return app;
    }
}