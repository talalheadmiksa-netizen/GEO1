using Microsoft.AspNetCore.Mvc;
using Najm.GeoLocator.BusinessApi.Interfaces;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Contracts.Enums;
using Najm.GeoLocator.Shared.Contracts.Requests;
using Najm.GeoLocator.Shared.Redis.Repositories;
using Najm.GeoLocator.Shared.Redis.Repositories.Interfaces;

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
                Status =  (int)SurveyorStatus.Active,
                VehicleType = (int)VehicleType.Car,
                AssignedCaseCount = 0,
                Latitude = 0,
                Longitude = 0,
                CityId = 0,
                ZoneId = 0,
                SubzoneId = 0
            });
            var surveyors = await surveyorCacheRepository.GetAllSurveyorsAsync(new SurveyorFilterRequest());
            return Results.Ok();
        });

        group.MapGet("/ClearAllAsync", async (ICaseCacheRepository cacheReop) =>
        {
            await cacheReop.ClearAllAsync();
        });
        group.MapPost("/signalR ", async (AssignCaseRequest request, ICaseMapService service, CancellationToken ct) =>
        {
            var result = await service.AssignCaseAsync(request, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : Results.BadRequest(result);
        });

        return app;
    }
}
