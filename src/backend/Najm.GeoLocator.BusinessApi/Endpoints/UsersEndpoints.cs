using System.Security.Claims;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.BusinessApi.Dtos;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Data.Models;
using Najm.GeoLocator.Shared.Data.Security;

namespace Najm.GeoLocator.BusinessApi.Endpoints;

public static class UsersEndpoints
{
    public static IEndpointRouteBuilder MapUsersEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/users")
            .WithTags("Users")
            .RequireAuthorization(policy => policy.RequireRole(AppRoles.Admin));

        group.MapGet("/GetPagination", GetUsersPagination)
            .Produces<PagedResult<UserResponse>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        group.MapGet("/{id}", GetUser)
            .Produces<UserResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        group.MapPost("/", CreateUser)
            .Produces<UserResponse>(StatusCodes.Status201Created)
            .Produces<IEnumerable<IdentityError>>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        group.MapPut("/{id}", UpdateUser)
            .Produces<UserResponse>(StatusCodes.Status200OK)
            .Produces<IEnumerable<IdentityError>>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        group.MapPatch("/{id}/activate", async (string id, ClaimsPrincipal principal, UserManager<ApplicationUser> userManager) =>
            await SetActive(id, true, principal, userManager))
            .Produces<UserResponse>(StatusCodes.Status200OK)
            .Produces<IEnumerable<IdentityError>>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        group.MapPatch("/{id}/deactivate", async (string id, ClaimsPrincipal principal, UserManager<ApplicationUser> userManager) =>
            await SetActive(id, false, principal, userManager))
            .Produces<UserResponse>(StatusCodes.Status200OK)
            .Produces<IEnumerable<IdentityError>>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        group.MapPost("/{id}/reset-password", ResetPassword)
            .Produces(StatusCodes.Status204NoContent)
            .Produces<IEnumerable<IdentityError>>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        group.MapDelete("/{id}", DeleteUser)
            .Produces(StatusCodes.Status204NoContent)
            .Produces<IEnumerable<IdentityError>>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden);

        return app;
    }

    private static async Task<IResult> GetUsersPagination(
        [AsParameters] UserFilterRequest filter,
        UserManager<ApplicationUser> userManager)
    {
        int pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
        int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;

        var query = userManager.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim().ToLower();

            query = query.Where(x =>
                x.FullName.ToLower().Contains(search) ||
                x.Email!.ToLower().Contains(search) ||
                x.UserName!.ToLower().Contains(search) ||
                x.PhoneNumber!.ToLower().Contains(search));
        }

        if (filter.IsActive.HasValue)
            query = query.Where(x => x.IsActive == filter.IsActive.Value);

        var allFilteredUsers = await query
            .OrderBy(x => x.FullName)
            .ToListAsync();

        var responses = new List<UserResponse>();

        foreach (var user in allFilteredUsers)
        {
            var response = await ToUserResponse(user, userManager);

            if (!string.IsNullOrWhiteSpace(filter.Role) &&
                (response.Roles == null || !response.Roles.Contains(filter.Role)))
            {
                continue;
            }

            responses.Add(response);
        }

        var totalCount = responses.Count;

        var items = responses
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return Results.Ok(new PagedResult<UserResponse>
        {
            TotalCount = totalCount,
            Items = items
        });
    }

    private static async Task<IResult> GetUser(string id, UserManager<ApplicationUser> userManager)
    {
        var user = await userManager.FindByIdAsync(id);
        return user is null ? Results.NotFound() : Results.Ok(await ToUserResponse(user, userManager));
    }

    private static async Task<IResult> CreateUser(
        CreateUserRequest request,
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager)
    {
        var normalizedRole = NormalizeRole(request.Role);
        if (!await roleManager.RoleExistsAsync(normalizedRole))
            return Results.BadRequest(new ErrorResponse("Invalid role."));

        var user = new ApplicationUser
        {
            FullName = request.FullName.Trim(),
            Email = request.Email.Trim(),
            UserName = request.Email.Trim(),
            EmailConfirmed = true,
            IsActive = request.IsActive
        };

        var createResult = await userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
            return Results.BadRequest(createResult.Errors);

        var roleResult = await userManager.AddToRoleAsync(user, normalizedRole);
        if (!roleResult.Succeeded)
            return Results.BadRequest(roleResult.Errors);

        return Results.Created($"/api/users/{user.Id}", await ToUserResponse(user, userManager));
    }

    private static async Task<IResult> UpdateUser(
        string id,
        UpdateUserRequest request,
        ClaimsPrincipal principal,
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager)
    {
        var user = await userManager.FindByIdAsync(id);
        if (user is null)
            return Results.NotFound();

        var normalizedRole = NormalizeRole(request.Role);
        if (!await roleManager.RoleExistsAsync(normalizedRole))
            return Results.BadRequest(new ErrorResponse("Invalid role."));

        user.FullName = request.FullName.Trim();
        user.Email = request.Email.Trim();
        user.UserName = request.Email.Trim();

        if (IsCurrentUser(id, principal) && !request.IsActive)
            return Results.BadRequest(new ErrorResponse("You cannot deactivate your own account."));

        user.IsActive = request.IsActive;
        user.UpdatedAtUtc = DateTime.UtcNow;

        var updateResult = await userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
            return Results.BadRequest(updateResult.Errors);

        var currentRoles = await userManager.GetRolesAsync(user);
        if (currentRoles.Count > 0)
            await userManager.RemoveFromRolesAsync(user, currentRoles);

        await userManager.AddToRoleAsync(user, normalizedRole);
        return Results.Ok(await ToUserResponse(user, userManager));
    }

    private static async Task<IResult> ResetPassword(
        string id,
        ResetPasswordRequest request,
        UserManager<ApplicationUser> userManager)
    {
        var user = await userManager.FindByIdAsync(id);
        if (user is null)
            return Results.NotFound();

        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        var result = await userManager.ResetPasswordAsync(user, token, request.NewPassword);
        return result.Succeeded ? Results.NoContent() : Results.BadRequest(result.Errors);
    }

    private static async Task<IResult> SetActive(
        string id,
        bool isActive,
        ClaimsPrincipal principal,
        UserManager<ApplicationUser> userManager)
    {
        var user = await userManager.FindByIdAsync(id);
        if (user is null)
            return Results.NotFound();

        if (!isActive && IsCurrentUser(id, principal))
            return Results.BadRequest(new ErrorResponse("You cannot deactivate your own account."));

        user.IsActive = isActive;
        user.UpdatedAtUtc = DateTime.UtcNow;
        var result = await userManager.UpdateAsync(user);
        return result.Succeeded ? Results.Ok(await ToUserResponse(user, userManager)) : Results.BadRequest(result.Errors);
    }

    private static async Task<IResult> DeleteUser(
        string id,
        ClaimsPrincipal principal,
        UserManager<ApplicationUser> userManager)
    {
        var user = await userManager.FindByIdAsync(id);
        if (user is null)
            return Results.NotFound();

        if (IsCurrentUser(id, principal))
            return Results.BadRequest(new ErrorResponse("You cannot delete your own account."));

        var result = await userManager.DeleteAsync(user);
        return result.Succeeded ? Results.NoContent() : Results.BadRequest(result.Errors);
    }

    private static string NormalizeRole(string role) =>
        string.Equals(role, AppRoles.Admin, StringComparison.OrdinalIgnoreCase) ? AppRoles.Admin : AppRoles.ViewUser;

    private static bool IsCurrentUser(string id, ClaimsPrincipal principal) =>
        string.Equals(principal.FindFirstValue(ClaimTypes.NameIdentifier), id, StringComparison.Ordinal);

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
