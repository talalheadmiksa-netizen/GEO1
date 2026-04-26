using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.BusinessApi.Data;
using Najm.GeoLocator.BusinessApi.Dtos;
using Najm.GeoLocator.BusinessApi.Security;
using Najm.GeoLocator.Shared.Data.Models;

namespace Najm.GeoLocator.BusinessApi.Controllers;

[ApiController]
[Route("api/user-filters/geolocator")]
[Authorize(Roles = AppRoles.AdminOrViewUser)]
public sealed class UserGeoLocatorFiltersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UserGeoLocatorFiltersController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<GeoLocatorFilterRequest>> Get()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
            return Unauthorized();

        var filter = await _db.UserGeoLocatorFilters.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId);
        if (filter is null)
            return Ok(new GeoLocatorFilterRequest(3, null, null, "Normal", null));

        return Ok(new GeoLocatorFilterRequest(filter.CityId, filter.ZoneId, filter.SubZoneId, filter.CaseType, filter.SurveyorStatus));
    }

    [HttpPut]
    public async Task<IActionResult> Save(GeoLocatorFilterRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
            return Unauthorized();

        var filter = await _db.UserGeoLocatorFilters.FirstOrDefaultAsync(x => x.UserId == userId);
        if (filter is null)
        {
            filter = new UserGeoLocatorFilter { UserId = userId, CreatedAtUtc = DateTime.UtcNow };
            _db.UserGeoLocatorFilters.Add(filter);
        }

        filter.CityId = request.CityId;
        filter.ZoneId = request.ZoneId;
        filter.SubZoneId = request.SubZoneId;
        filter.CaseType = request.CaseType;
        filter.SurveyorStatus = request.SurveyorStatus;
        filter.UpdatedAtUtc = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }
}
