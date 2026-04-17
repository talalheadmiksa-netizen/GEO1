using Najm.GeoLocator.BusinessApi.Interfaces;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Requests;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class SurveyorEndpoints
{
    public static IEndpointRouteBuilder MapSurveyorEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/surveyors").WithTags("Surveyors");

        group.MapPost("/", async (CreateSurveyorRequest request, SurveyorCommandService service, CancellationToken ct) =>
        {
            var result = await service.CreateSurveyorAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });
          
        group.MapGet("/getAll", (ISurveyorMapService s) => s.GetSurveyorsOnMapAsync());

        group.MapGet("/{id}/cases", (string id, ISurveyorMapService s) =>
            s.GetSurveyorCasesAsync(id));

        group.MapGet("/reassignment/{caseId}", (string caseId, ISurveyorMapService s) =>
            s.GetAvailableSurveyorsForReassignmentAsync(caseId));

        group.MapPost("/reassign", async (string caseId, string newSurveyorId, ISurveyorMapService s) =>
        {
            var result = await s.ReassignCaseAsync(caseId, newSurveyorId);
            return result ? Results.Ok() : Results.BadRequest();
        });
         
        return app;
    }
}
