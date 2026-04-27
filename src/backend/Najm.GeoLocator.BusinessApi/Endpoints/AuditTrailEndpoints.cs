using Najm.GeoLocator.BusinessApi.Security;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Service.Implementation;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class AuditTrailEndpoints
{
    public static IEndpointRouteBuilder MapAuditTrailEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auditTrail")
            .WithTags("AuditTrail");
        //.RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapPost("/GetPagination", async (IAuditTrailService service, AuditTrailFilterRequest filter) =>
        {
            var result = await service.GetPaginationAsync(filter);
            return Results.Ok(result);
        });
        //.RequireAuthorization(AuthPolicies.RequireAdmin);

        group.MapGet("/Details/{id:long}", async (long id, IAuditTrailService service) =>
        {
            var result = await service.GetDetailsAsync(id);
            return Results.Ok(result);
        });
        //.RequireAuthorization(AuthPolicies.RequireAdmin); 

        return app;
    }
}