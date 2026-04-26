using Najm.GeoLocator.Shared.Service.Interface;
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
            return Results.Ok(await service.CreateSurveyorAsync(request, ct)); 
        });

        group.MapPost("/Update", async (UpdateSurveyorRequest request, ISurveyorMapService service, CancellationToken ct) =>
        {
            return Results.Ok(await service.UpdateSurveyorAsync(request, ct));
        });

        group.MapPost("/Get", async (ISurveyorMapService service, SurveyorFilterRequest filter) =>
        {
            var result = await service.GetSurveyorsAsync(filter);
            return Results.Ok(result);
        });

        group.MapPost("/GetPagination", async (ISurveyorMapService service, SurveyorFilterRequest filter) =>
        {
            var result = await service.GetSurveyorsPaginationAsync(filter);
            return Results.Ok(result);
        });

        group.MapGet("/Details/{id}", async (string id, ISurveyorMapService service) =>
        {
            var result = await service.GetSurveyorDetailsAsync(id);
            return Results.Ok(result);
        });

        group.MapGet("/GetAvailableSurveyors/{caseId}", async (string caseId, ISurveyorMapService service) =>
        {
            var result = await service.GetAvailableSurveyorsForReassignmentAsync(caseId);
            return Results.Ok(result);
        });
       
        //group.MapPost("/reassign", async (string caseId, string newSurveyorId, ISurveyorMapService service) =>
        //{
        //    var result = await service.ReassignCaseAsync(caseId, newSurveyorId);
        //    return result ? Results.Ok() : Results.BadRequest();
        //});

        return app;
    }
}
