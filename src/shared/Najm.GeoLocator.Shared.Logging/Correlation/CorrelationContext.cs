namespace Najm.GeoLocator.Shared.Logging.Correlation;

public static class CorrelationContext
{
    public static string Ensure(string? correlationId) =>
        string.IsNullOrWhiteSpace(correlationId) ? Guid.NewGuid().ToString("N") : correlationId;
}
