using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Najm.GeoLocator.BusinessApi.Security;

namespace Najm.GeoLocator.BusinessApi.Controllers;

[ApiController]
[Route("api/geolocator-auth-example")]
public sealed class GeoLocatorAuthorizationExampleController : ControllerBase
{
    [HttpGet("view-data")]
    [Authorize(Roles = AppRoles.AdminOrViewUser)]
    public IActionResult ViewData() => Ok(new { message = "Admin and ViewUser can access view data." });

    [HttpPost("reassign-case")]
    [Authorize(Roles = AppRoles.Admin)]
    public IActionResult ReassignCase() => Ok(new { message = "Only Admin can reassign cases." });
}
