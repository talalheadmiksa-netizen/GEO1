namespace Najm.GeoLocator.BusinessApi.Security;

public static class AppRoles
{
    public const string Admin = "Admin";
    public const string ViewUser = "ViewUser";
    public const string AdminOrViewUser = Admin + "," + ViewUser;
}
