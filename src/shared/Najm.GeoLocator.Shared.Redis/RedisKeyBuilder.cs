namespace Najm.GeoLocator.Shared.Redis;

public static class RedisKeyBuilder
{
    public static string Surveyor(string id) => $"surveyor:{id}";
    public static string Case(string id) => $"case:{id}";
    public static string SurveyorCases(string surveyorId) => $"surveyor:{surveyorId}:cases";
    public static string SurveyorsByStatus(string status) => $"surveyors:status:{status.ToLowerInvariant()}";
    public static string CasesByStatus(string status) => $"cases:status:{status.ToLowerInvariant()}";
    public static string SurveyorsByCity(int cityId) => $"surveyors:city:{cityId}";
    public static string CasesByCity(int cityId) => $"cases:city:{cityId}";
    public static string ActiveCases() => "cases:active";
    public static string ActiveSurveyors() => "surveyors:active";
    public static string DashboardMetrics() => "dashboard:metrics";
}
