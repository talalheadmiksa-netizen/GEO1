using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.BusinessApi.Dtos;
using Najm.GeoLocator.Shared.Data; 
using Najm.GeoLocator.Shared.Data.Models;
using Najm.GeoLocator.Shared.Data.Security;
using System.Security.Claims;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class UserGeoLocatorFiltersEndpoints
{
    public static IEndpointRouteBuilder MapUserGeoLocatorFiltersEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/user-filters/geolocator")
            .WithTags("User GeoLocator Filters")
            .RequireAuthorization(policy => policy.RequireRole(AppRoles.Admin, AppRoles.ViewUser));

        group.MapGet("/", Get);
        group.MapPut("/", Save);

        return app;
    }

    private static async Task<IResult> Get(
        ClaimsPrincipal principal,
        [FromServices] GeoLocatorDbContext db)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
            return Results.Unauthorized();

        var filter = await db.UserGeoLocatorFilters
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (filter is null)
        {
            return Results.Ok(new GeoLocatorFilterRequest(
                3,
                null,
                null,
                "Normal",
                null));
        }

        return Results.Ok(new GeoLocatorFilterRequest(
            filter.CityId,
            filter.ZoneId,
            filter.SubZoneId,
            filter.CaseType,
            filter.SurveyorStatus));
    }

    private static async Task<IResult> Save(
        [FromBody] GeoLocatorFilterRequest request,
        ClaimsPrincipal principal,
        [FromServices] GeoLocatorDbContext db)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
            return Results.Unauthorized();

        var filter = await db.UserGeoLocatorFilters
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (filter is null)
        {
            filter = new UserGeoLocatorFilter
            {
                UserId = userId,
                CreatedAtUtc = DateTime.UtcNow
            };

            db.UserGeoLocatorFilters.Add(filter);
        }

        filter.CityId = request.CityId;
        filter.ZoneId = request.ZoneId;
        filter.SubZoneId = request.SubZoneId;
        filter.CaseType = request.CaseType;
        filter.SurveyorStatus = request.SurveyorStatus;
        filter.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync();

        return Results.NoContent();
    }
}