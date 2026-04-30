using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Najm.GeoLocator.BusinessApi.Dtos;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Data.Models;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth")
            .WithTags("Auth");

        group.MapPost("/login", Login)
            .Produces<AuthResponse>(StatusCodes.Status200OK)
            .Produces<ErrorResponse>(StatusCodes.Status401Unauthorized)
            .AllowAnonymous();

        group.MapGet("/me", Me)
            .Produces<UserResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .RequireAuthorization();

        return app;
    }

    private static async Task<IResult> Login(
        LoginRequest request,
        UserManager<ApplicationUser> userManager,
        ITokenService tokenService)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is null || !user.IsActive || !await userManager.CheckPasswordAsync(user, request.Password))
            return Results.Json(new ErrorResponse("Invalid email or password."), statusCode: StatusCodes.Status401Unauthorized);

        var (token, expiresAtUtc) = await tokenService.CreateTokenAsync(user);
        return Results.Ok(new AuthResponse(token, expiresAtUtc, await ToUserResponse(user, userManager)));
    }

    private static async Task<IResult> Me(
        ClaimsPrincipal principal,
        UserManager<ApplicationUser> userManager)
    {
        var user = await userManager.GetUserAsync(principal);
        if (user is null)
            return Results.Unauthorized();

        return Results.Ok(await ToUserResponse(user, userManager));
    }

    private static async Task<UserResponse> ToUserResponse(
        ApplicationUser user,
        UserManager<ApplicationUser> userManager) => new(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            user.UserName ?? string.Empty,
            user.IsActive,
            (await userManager.GetRolesAsync(user)).ToList());
}
