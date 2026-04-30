using Microsoft.AspNetCore.Mvc;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;
using Najm.GeoLocator.Shared.Service.Interface;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class TestEndpoints
{
    public static IEndpointRouteBuilder MapTestEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/tests").WithTags("Tests");
        group.MapPost("/", async (CreateCaseRequest request, ISurveyorCacheRepository surveyorCacheRepository, CancellationToken ct) =>
        {
            await surveyorCacheRepository.UpsertAsync(new SurveyorMapDto
            {
                Id = "surveyor.Id",
                Name = "surveyor.Name",
                Status = (int)SurveyorStatus.Active,
                VehicleType = (int)VehicleType.Car,
                AssignedCaseCount = 0,
                Latitude = 0,
                Longitude = 0,
                CityId = 0,
                ZoneId = 0,
                SubzoneId = 0
            });
            var surveyors = await surveyorCacheRepository.GetSurveyorsAsync(new SurveyorFilterRequest());
            return Results.Ok();
        })
        .Produces(StatusCodes.Status200OK);

        group.MapGet("/ClearAllAsync", async (ICaseCacheRepository cacheReop) =>
        {
            await cacheReop.ClearAllAsync();
        })
        .Produces(StatusCodes.Status200OK);

        group.MapGet("/SyncData", async ([FromServices] ICaseSyncService caseSyncService, [FromServices] ISurveyorSyncService surveyorSyncService, CancellationToken ct) =>
        {
            await caseSyncService.SyncAsync(ct);
            await surveyorSyncService.SyncAsync(ct);
        })
        .Produces(StatusCodes.Status200OK);


        return app;
    }
}
