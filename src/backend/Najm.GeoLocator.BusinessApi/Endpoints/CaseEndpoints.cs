using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Interface;
using Najm.GeoLocator.BusinessApi.Services;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class CaseEndpoints
{
    public static IEndpointRouteBuilder MapCaseEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/cases")
            .WithTags("Cases")
            .RequireAuthorization(AuthPolicies.RequireGeoLocatorView);

        group.MapPost("/Create", async (
            CreateCaseRequest request,
            ICaseMapService service,
            ISimulatorControlClient simulator,
            CancellationToken ct) =>
        {
            var caseDto = await service.CreateCaseAsync(request, ct);
            simulator.SendCaseCreated(caseDto);
            return Results.Ok(true);
        })
        .RequireAuthorization(AuthPolicies.RequireAdmin);

        group.MapPut("/Update", async (
            UpdateCaseRequest request,
            ICaseMapService service,
            ISimulatorControlClient simulator,
            CancellationToken ct) =>
        {
            var updated = await service.UpdateCaseAsync(request, ct);
            if (updated)
            {
                var caseDto = await service.GetCaseDetailsAsync(request.Id);
                if (caseDto is not null)
                {
                    simulator.SendCaseUpdated(caseDto);
                }
            }

            return Results.Ok(updated);
        })
        .RequireAuthorization(AuthPolicies.RequireAdmin);

        group.MapPost("/Assign", async (
            AssignCaseRequest request,
            ICaseMapService service,
            ISimulatorControlClient simulator,
            CancellationToken ct) =>
        {
            var result = await service.AssignCaseAsync(request, ct);
            if (result.IsSuccess)
            {
                var caseDto = await service.GetCaseDetailsAsync(request.CaseId);
                if (caseDto is not null)
                {
                    simulator.SendCaseAssigned(caseDto, request.SurveyorId);
                }
            }

            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        })
        .RequireAuthorization(AuthPolicies.RequireAdmin);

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
