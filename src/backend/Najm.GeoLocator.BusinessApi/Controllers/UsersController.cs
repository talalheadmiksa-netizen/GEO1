using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Najm.GeoLocator.BusinessApi.Dtos;
using Najm.GeoLocator.BusinessApi.Security;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Core.Results;
using Najm.GeoLocator.Shared.Data.Models;

namespace Najm.GeoLocator.BusinessApi.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = AppRoles.Admin)]
public sealed class UsersController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;

    public UsersController(UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager)
    {
        _userManager = userManager;
        _roleManager = roleManager;
    }

    [HttpGet("GetPagination")]
    public async Task<ActionResult<PagedResult<UserResponse>>> GetUsersPagination(
      [FromQuery] UserFilterRequest filter)
    {
        int pageNumber = filter.PageNumber <= 0 ? 1 : filter.PageNumber;
        int pageSize = filter.PageSize <= 0 ? 10 : filter.PageSize;

        var query = _userManager.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim().ToLower();

            query = query.Where(x =>
                x.FullName.ToLower().Contains(search) ||
                x.Email.ToLower().Contains(search) ||
                x.UserName.ToLower().Contains(search) ||
                x.PhoneNumber.ToLower().Contains(search));
        }

        if (filter.IsActive.HasValue)
            query = query.Where(x => x.IsActive == filter.IsActive.Value);

        var allFilteredUsers = await query
            .OrderBy(x => x.FullName)
            .ToListAsync();

        var responses = new List<UserResponse>();

        foreach (var user in allFilteredUsers)
        {
            var response = await ToUserResponse(user);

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

        return Ok(new PagedResult<UserResponse>
        {
            TotalCount = totalCount,
            Items = items
        });
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<UserResponse>> GetUser(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        return user is null ? NotFound() : Ok(await ToUserResponse(user));
    }

    [HttpPost]
    public async Task<ActionResult<UserResponse>> CreateUser(CreateUserRequest request)
    {
        var normalizedRole = NormalizeRole(request.Role);
        if (!await _roleManager.RoleExistsAsync(normalizedRole))
            return BadRequest(new { message = "Invalid role." });

        var user = new ApplicationUser
        {
            FullName = request.FullName.Trim(),
            Email = request.Email.Trim(),
            UserName = request.Email.Trim(),
            EmailConfirmed = true,
            IsActive = request.IsActive
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
            return BadRequest(createResult.Errors);

        var roleResult = await _userManager.AddToRoleAsync(user, normalizedRole);
        if (!roleResult.Succeeded)
            return BadRequest(roleResult.Errors);

        return CreatedAtAction(nameof(GetUser), new { id = user.Id }, await ToUserResponse(user));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<UserResponse>> UpdateUser(string id, UpdateUserRequest request)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
            return NotFound();

        var normalizedRole = NormalizeRole(request.Role);
        if (!await _roleManager.RoleExistsAsync(normalizedRole))
            return BadRequest(new { message = "Invalid role." });

        user.FullName = request.FullName.Trim();
        user.Email = request.Email.Trim();
        user.UserName = request.Email.Trim();

        if (IsCurrentUser(id) && !request.IsActive)
            return BadRequest(new { message = "You cannot deactivate your own account." });

        user.IsActive = request.IsActive;
        user.UpdatedAtUtc = DateTime.UtcNow;

        var updateResult = await _userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
            return BadRequest(updateResult.Errors);

        var currentRoles = await _userManager.GetRolesAsync(user);
        if (currentRoles.Count > 0)
            await _userManager.RemoveFromRolesAsync(user, currentRoles);

        await _userManager.AddToRoleAsync(user, normalizedRole);
        return Ok(await ToUserResponse(user));
    }

    [HttpPatch("{id}/activate")]
    public Task<ActionResult<UserResponse>> ActivateUser(string id) => SetActive(id, true);

    [HttpPatch("{id}/deactivate")]
    public Task<ActionResult<UserResponse>> DeactivateUser(string id) => SetActive(id, false);

    [HttpPost("{id}/reset-password")]
    public async Task<IActionResult> ResetPassword(string id, ResetPasswordRequest request)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
            return NotFound();

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        var result = await _userManager.ResetPasswordAsync(user, token, request.NewPassword);
        return result.Succeeded ? NoContent() : BadRequest(result.Errors);
    }

    private async Task<ActionResult<UserResponse>> SetActive(string id, bool isActive)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
            return NotFound();

        if (!isActive && IsCurrentUser(id))
            return BadRequest(new { message = "You cannot deactivate your own account." });

        user.IsActive = isActive;
        user.UpdatedAtUtc = DateTime.UtcNow;
        var result = await _userManager.UpdateAsync(user);
        return result.Succeeded ? Ok(await ToUserResponse(user)) : BadRequest(result.Errors);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
            return NotFound();

        if (IsCurrentUser(id))
            return BadRequest(new { message = "You cannot delete your own account." });

        var result = await _userManager.DeleteAsync(user);

        return result.Succeeded ? NoContent() : BadRequest(result.Errors);
    }

    private static string NormalizeRole(string role) =>
        string.Equals(role, AppRoles.Admin, StringComparison.OrdinalIgnoreCase) ? AppRoles.Admin : AppRoles.ViewUser;

    private bool IsCurrentUser(string id) =>
        string.Equals(User.FindFirstValue(ClaimTypes.NameIdentifier), id, StringComparison.Ordinal);

    private async Task<UserResponse> ToUserResponse(ApplicationUser user) => new(
        user.Id,
        user.FullName,
        user.Email ?? string.Empty,
        user.UserName ?? string.Empty,
        user.IsActive,
        (await _userManager.GetRolesAsync(user)).ToList());
}
