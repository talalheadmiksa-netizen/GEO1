using Najm.GeoLocator.BusinessApi.Interfaces; 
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
          
        group.MapGet("/GetAll", (ISurveyorMapService s) => s.GetAllSurveyorsAsync());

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
