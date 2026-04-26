using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Najm.GeoLocator.BusinessApi.Dtos;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Data.Models;

namespace Najm.GeoLocator.BusinessApi.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ITokenService _tokenService;

    public AuthController(UserManager<ApplicationUser> userManager, ITokenService tokenService)
    {
        _userManager = userManager;
        _tokenService = tokenService;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null || !user.IsActive || !await _userManager.CheckPasswordAsync(user, request.Password))
            return Unauthorized(new { message = "Invalid email or password." });

        var (token, expiresAtUtc) = await _tokenService.CreateTokenAsync(user);
        return Ok(new AuthResponse(token, expiresAtUtc, await ToUserResponse(user)));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserResponse>> Me()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user is null)
            return Unauthorized();

        return Ok(await ToUserResponse(user));
    }

    private async Task<UserResponse> ToUserResponse(ApplicationUser user) => new(
        user.Id,
        user.FullName,
        user.Email ?? string.Empty,
        user.UserName ?? string.Empty,
        user.IsActive,
        (await _userManager.GetRolesAsync(user)).ToList());
}
