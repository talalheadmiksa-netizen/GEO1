using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis;

public static class RedisKeyBuilder
{
    public static string Surveyor(string id) => $"surveyor:{id}";
    public static string SurveyorsByStatus(int status) => $"surveyors:status:{status}";
    public static string SurveyorsByCity(int cityId) => $"surveyors:city:{cityId}";
    public static string ActiveSurveyors() => "surveyors:active";
    

    // Hash: case data
    public static string Case(string id) => $"case:{id}";

    // Sorted Sets (score = creation timestamp for stable ordering)
    public static string AllCasesIds() => "cases:all";
    public static string CasesBySurveyor(string surveyorId) => $"cases:surveyor:{surveyorId}";
    public static string CasesByStatus(int status) => $"cases:status:{status}";
    public static string CasesByCity(int cityId) => $"cases:city:{cityId}";
    public static string ActiveCases() => "cases:active";

    // Temp key for intersect results (TTL-based, per-request) tmp:cases:filter
    public static string TempCasesFilter(string token) => $"temp:cases:filter:{token}"; 


    public static string DashboardMetrics() => "dashboard:metrics";
}
