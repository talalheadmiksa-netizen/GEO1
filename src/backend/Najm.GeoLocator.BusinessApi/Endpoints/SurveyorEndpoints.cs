using Azure.Core;
using Najm.GeoLocator.BusinessApi.Interfaces;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class SurveyorEndpoints
{
    public static IEndpointRouteBuilder MapSurveyorEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/surveyors").WithTags("Surveyors");

        group.MapPost("/Create", async (CreateSurveyorRequest request, ISurveyorMapService service, CancellationToken ct) =>
        {
            var result = await service.CreateSurveyorAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });

        group.MapPost("/Get", async (ISurveyorMapService service, SurveyorFilterRequest filter) =>
        {
            var result = await service.GetAllSurveyorsAsync(filter);
            return Results.Ok(result);
        });

        group.MapPost("/GetPagination", async (ISurveyorMapService service, SurveyorFilterRequest filter) =>
        {
            var result = await service.GetSurveyorsPaginationAsync(filter);
            return Results.Ok(result);
        });


        group.MapGet("/GetAll", async (ISurveyorMapService s) => s.GetSurveyorsPaginationAsync(new SurveyorFilterRequest()).Result.Items);

        group.MapGet("/GetCasesBySurveyorId/{id}", (string id, ISurveyorMapService service) =>
            service.GetSurveyorCasesAsync(id));

        group.MapGet("/GetAvailableSurveyors/{caseId}", (string caseId, ISurveyorMapService service) =>
            service.GetAvailableSurveyorsForReassignmentAsync(caseId));


        //group.MapPost("/reassign", async (string caseId, string newSurveyorId, ISurveyorMapService service) =>
        //{
        //    var result = await service.ReassignCaseAsync(caseId, newSurveyorId);
        //    return result ? Results.Ok() : Results.BadRequest();
        //});

        return app;
    }
}
