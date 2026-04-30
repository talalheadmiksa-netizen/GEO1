using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Data.Security;
using Najm.GeoLocator.Shared.Service.Interface;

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
        .Produces<bool>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden)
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
        .Produces<bool>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden)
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
        .Produces<object>(StatusCodes.Status200OK)
        .Produces<object>(StatusCodes.Status400BadRequest)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden)
        .RequireAuthorization(AuthPolicies.RequireAdmin);

        group.MapPost("/Get", async (ICaseMapService service, CaseFilterRequest filter) =>
        {
            var result = await service.GetCasesAsync(filter);
            return Results.Ok(result);
        })
        .Produces<PagedResult<List<CaseMapDto>>>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden);

        group.MapPost("/GetPagination", async (ICaseMapService service, CaseFilterRequest filter) =>
        {
            var result = await service.GetCasesPaginationAsync(filter);
            return Results.Ok(result);
        })
        .Produces<PagedResult<CaseMapDto>>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden);

        group.MapGet("/Details/{id}", async (string id, ICaseMapService service) =>
        {
            var result = await service.GetCaseDetailsAsync(id);
            return Results.Ok(result);
        })
        .Produces<CaseMapDto>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden);

        group.MapGet("/GetCasesBySurveyorId/{id}", async (string id, ICaseMapService service) =>
        {
            var result = await service.GetCasesBySurveyorIdAsync(id);
            return Results.Ok(result);
        })
        .Produces<List<CaseMapDto>>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden);

        group.MapGet("/GetCaseTypesLookups", () =>
        {
            var result = Enum.GetValues(typeof(CaseType))
                .Cast<CaseType>()
                .Select(caseType => new LookupResponse((int)caseType, caseType.ToString()));

            return Results.Ok(result);
        })
        .Produces<IEnumerable<LookupResponse>>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden);

        group.MapGet("/GetCaseStatusLookups", () =>
        {
            var result = Enum.GetValues(typeof(CaseStatus))
                .Cast<CaseStatus>()
                .Select(caseStatus => new LookupResponse((int)caseStatus, caseStatus.ToString()));

            return Results.Ok(result);
        })
        .Produces<IEnumerable<LookupResponse>>(StatusCodes.Status200OK)
        .Produces(StatusCodes.Status401Unauthorized)
        .Produces(StatusCodes.Status403Forbidden);

        return app;
    }
}

public sealed record LookupResponse(int Id, string Name);
