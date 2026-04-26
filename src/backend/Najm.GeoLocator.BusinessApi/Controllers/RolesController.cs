using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Najm.GeoLocator.BusinessApi.Security;

namespace Najm.GeoLocator.BusinessApi.Controllers;

[ApiController]
[Route("api/roles")]
[Authorize(Roles = AppRoles.Admin)]
public sealed class RolesController : ControllerBase
{
    [HttpGet]
    public ActionResult<IReadOnlyList<string>> GetRoles() => Ok(new[] { AppRoles.Admin, AppRoles.ViewUser });
}
