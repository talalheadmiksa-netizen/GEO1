using Najm.GeoLocator.BusinessApi.Interfaces;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Requests;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class CaseEndpoints
{
    public static IEndpointRouteBuilder MapCaseEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/cases").WithTags("Cases");

        group.MapPost("/", async (CreateCaseRequest request, CaseCommandService service , CancellationToken ct) =>
        {
            var result = await service.CreateCaseAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });

        group.MapPost("/assign", async (AssignCaseRequest request, CaseCommandService service, CancellationToken ct) =>
        {
            var result = await service.AssignCaseAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });

        group.MapPost("/reassign", async (ReassignCaseRequest request, CaseCommandService service, CancellationToken ct) =>
        {
            var result = await service.ReassignCaseAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });
   
        group.MapGet("/getAll", (ICaseMapService s) => s.GetCasesOnMapAsync());

        group.MapGet("/Details/{id}", (string id, ICaseMapService s) => s.GetCaseDetailsAsync(id));

        return app;
    }
}
