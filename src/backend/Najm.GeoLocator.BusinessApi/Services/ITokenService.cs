using Najm.GeoLocator.Shared.Data.Models;

namespace Najm.GeoLocator.BusinessApi.Services;

public interface ITokenService
{
    Task<(string Token, DateTime ExpiresAtUtc)> CreateTokenAsync(ApplicationUser user);
}
