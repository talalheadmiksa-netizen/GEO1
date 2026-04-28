using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class AuditTrailEndpoints
{
    public static IEndpointRouteBuilder MapAuditTrailEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auditTrail")
            .WithTags("AuditTrail").RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapPost("/Details", async (IAuditTrailService service, AuditTrailFilterRequest filter) =>
        { 
            return Results.Ok(await service.GetAuditTrailDetailsAsync(filter));
        }).RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapGet("/GetAllEventTypesLookup", () =>
        { 
            return Results.Ok(EventTypes.GetAllEventTypes());
        }).RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapGet("/GetAllSurveyorsLookup", async (ISurveyorMapService service) =>
        { 
            return Results.Ok(await service.GetSurveyorsLookupAsync());
        })
        .RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapGet("/GetAllCasesLookup", async (ICaseMapService service) =>
        { 
            return Results.Ok(await service.GetCasesLookupAsync());
        })
        .RequireAuthorization(AuthPolicies.RequireGeoLocatorView);
         
        return app;
    } 
}