using StackExchange.Redis;

namespace Najm.GeoLocator.Shared.Redis;

public static class RedisKeyBuilder
{
    // Hash: Surveyor Data
    public static string Surveyor(string id) => $"surveyor:{id}";

    // Sorted Sets (score = creation timestamp for stable ordering)
    public static string AllSurveyorsIds() => "surveyors:all";
    public static string SurveyorsByStatus(int status) => $"surveyors:status:{status}";
    public static string SurveyorsByName(string name) => $"surveyors:name:{name}";
    public static string SurveyorsByCity(int cityId) => $"surveyors:city:{cityId}";
    //[deprecated]
    public static string ActiveSurveyors() => "surveyors:active";

    // Temp key for intersect results (TTL-based, per-request)
    public static string TempSurveyorsFilter(string token) => $"temp:surveyors:filter:{token}";



    // Hash: Case Data
    public static string Case(string id) => $"case:{id}";

    // Sorted Sets (score = creation timestamp for stable ordering)
    public static string AllCasesIds() => "cases:all";
    public static string CasesBySurveyor(string surveyorId) => $"cases:surveyor:{surveyorId}";
    public static string CasesByStatus(int status) => $"cases:status:{status}";
    public static string CasesByCaseNumber(string caseNumber) => $"cases:caseNumber:{caseNumber}";
    public static string CasesByType(int type) => $"cases:type:{type}"; 
    public static string CasesByCity(int cityId) => $"cases:city:{cityId}";
    public static string CasesByZone(int zoneId) => $"cases:zone:{zoneId}";
    public static string CasesBySubzone(int subzoneId) => $"cases:subzone:{subzoneId}";
    //[deprecated]
    public static string ActiveCases() => "cases:active";

    // Temp key for intersect results (TTL-based, per-request)
    public static string TempCasesFilter(string token) => $"temp:cases:filter:{token}"; 


    public static string DashboardMetrics() => "dashboard:metrics";
}
