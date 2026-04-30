namespace Najm.GeoLocator.BusinessApi.Dtos;

public sealed record LoginRequest(string Email, string Password);

public sealed record AuthResponse(
    string Token,
    DateTime ExpiresAtUtc,
    UserResponse User);

public sealed record CreateUserRequest(
    string FullName,
    string Email,
    string Password,
    string Role,
    bool IsActive = true);

public sealed record UpdateUserRequest(
    string FullName,
    string Email,
    string Role,
    bool IsActive);

public sealed record ResetPasswordRequest(string NewPassword);

public sealed record UserResponse(
    string Id,
    string FullName,
    string Email,
    string UserName,
    bool IsActive,
    IReadOnlyList<string> Roles);

public sealed record GeoLocatorFilterRequest(
    int? CityId,
    int? ZoneId,
    int? SubZoneId,
    string? CaseType,
    string? SurveyorStatus);

public sealed record ErrorResponse(string Message);
