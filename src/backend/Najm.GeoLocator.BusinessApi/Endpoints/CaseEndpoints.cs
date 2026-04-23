using Najm.GeoLocator.BusinessApi.Interfaces;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Requests;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class CaseEndpoints
{
    public static IEndpointRouteBuilder MapCaseEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/cases").WithTags("Cases");

        group.MapPost("/Create", async (CreateCaseRequest request, ICaseMapService service, CancellationToken ct) =>
        {
            var result = await service.CreateCaseAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });

        group.MapPost("/Assign", async (AssignCaseRequest request, ICaseMapService service, CancellationToken ct) =>
        {
            var result = await service.AssignCaseAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });

        group.MapPost("/Reassign", async (ReassignCaseRequest request, ICaseMapService service, CancellationToken ct) =>
        {
            var result = await service.ReassignCaseAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });

        group.MapPost("/Get", async (ICaseMapService service, CaseFilterRequest filter) =>
        {
            var result = await service.GetCasesAsync(filter);
            return Results.Ok(result);
        });

        group.MapPost("/GetPagination", async (ICaseMapService service, CaseFilterRequest filter) =>
        {
            var result = await service.GetCasesPaginationAsync(filter);
            return Results.Ok(result);
        });

        group.MapGet("/Details/{id}", async (string id, ICaseMapService service) =>
        {
            var result = await service.GetCaseDetailsAsync(id);
            return Results.Ok(result);
        });
        group.MapGet("/GetCasesBySurveyorId/{id}", async (string id, ICaseMapService service) =>
        {
           var result = await service.GetCasesBySurveyorIdAsync(id);
            return Results.Ok(result);
        });


        group.MapGet("/GetCaseTypesLookups", () =>
        {
            var result = Enum.GetValues(typeof(CaseType))
                .Cast<CaseType>()
                .Select(caseType => new
                {
                    Id = (int)caseType,
                    Name = caseType.ToString()
                });

            return Results.Ok(result);
        });


        group.MapGet("/GetCaseStatusLookups", () =>
        {
            var result = Enum.GetValues(typeof(CaseStatus))
                .Cast<CaseStatus>()
                .Select(caseStatus => new
                {
                    Id = (int)caseStatus,
                    Name = caseStatus.ToString()
                });

            return Results.Ok(result);
        });

        return app;
    }
}
