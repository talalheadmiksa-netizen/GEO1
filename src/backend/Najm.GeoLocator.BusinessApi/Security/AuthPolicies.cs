using Microsoft.AspNetCore.Authorization;

namespace Najm.GeoLocator.Shared.Data.Security;

public static class AuthPolicies
{
    public static void RequireGeoLocatorView(AuthorizationPolicyBuilder policy)
    {
        policy.RequireRole(AppRoles.Admin, AppRoles.ViewUser);
    }

    public static void RequireAdmin(AuthorizationPolicyBuilder policy)
    {
        policy.RequireRole(AppRoles.Admin);
    }
}