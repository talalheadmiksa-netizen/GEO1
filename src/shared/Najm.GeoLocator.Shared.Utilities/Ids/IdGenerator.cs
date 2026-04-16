namespace Najm.GeoLocator.Shared.Utilities.Ids;

/// <summary>
/// Simple readable id generator for the POC. In production this can be replaced with domain-approved identifiers.
/// </summary>
public static class IdGenerator
{
    public static string NewCaseId(int sequence) => $"CASE-{DateTime.UtcNow:yyyyMMdd}-{sequence:000000}";
    public static string NewSurveyorId(int sequence) => $"SVY-{DateTime.UtcNow:yyyyMMdd}-{sequence:000000}";
    public static string NewJourneyId(int sequence) => $"JRN-{DateTime.UtcNow:yyyyMMdd}-{sequence:000000}";
}
