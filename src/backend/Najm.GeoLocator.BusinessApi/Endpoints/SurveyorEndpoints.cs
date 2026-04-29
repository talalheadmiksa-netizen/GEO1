using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class SurveyorEndpoints
{
    public static IEndpointRouteBuilder MapSurveyorEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/surveyors")
            .WithTags("Surveyors")
            .RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapPost("/Create", async (
            CreateSurveyorRequest request,
            ISurveyorMapService service,
            ISimulatorControlClient simulator,
            CancellationToken ct) =>
        {
            var surveyorDto = await service.CreateSurveyorAsync(request, ct);
            simulator.SendSurveyorCreated(surveyorDto);
            return Results.Ok(true);
        })
        .RequireAuthorization(AuthPolicies.RequireAdmin);

        group.MapPut("/Update", async (
            UpdateSurveyorRequest request,
            ISurveyorMapService service,
            ISimulatorControlClient simulator,
            CancellationToken ct) =>
        {
            var updated = await service.UpdateSurveyorAsync(request, ct);
            if (!updated)
            {
                return Results.Ok(false);
            }

            var surveyorDto = await service.GetSurveyorDetailsAsync(request.Id);
            if (surveyorDto != null)
            {
                simulator.SendSurveyorUpdated(surveyorDto);
                simulator.SendSurveyorStatusChanged(surveyorDto);
            }

            return Results.Ok(true);
        })
        .RequireAuthorization(AuthPolicies.RequireAdmin);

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
        })
        .RequireAuthorization(AuthPolicies.RequireAdmin);

        return app;
    }
}
