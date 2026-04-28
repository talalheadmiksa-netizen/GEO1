using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Implementation;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class AuditTrailEndpoints
{
    public static IEndpointRouteBuilder MapAuditTrailEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auditTrail")
            .WithTags("AuditTrail").RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        //group.MapPost("/GetPagination", async (IAuditTrailService service, AuditTrailFilterRequest filter) =>
        //{
        //    var result = await service.GetPaginationAsync(filter);
        //    return Results.Ok(result);
        //});
        //.RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapPost("/Details", async (IAuditTrailService service, AuditTrailFilterRequest filter) =>
        {
            var result = await service.GetAuditTrailDetailsAsync(filter);
            return Results.Ok(result);
        }).RequireAuthorization(AuthPolicies.RequireGeoLocatorView);


        group.MapGet("/api/GetAllEventTypesLookup", () =>
        {
            var result = EventTypes.GetAllEventTypes();
            return Results.Ok(result);
        }).RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        return app;
    } 
}