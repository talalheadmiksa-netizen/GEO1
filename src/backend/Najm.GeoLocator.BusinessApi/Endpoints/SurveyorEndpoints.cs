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

        return app;
    }
}
