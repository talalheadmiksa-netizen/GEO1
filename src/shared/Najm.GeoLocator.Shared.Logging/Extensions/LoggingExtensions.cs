using Microsoft.Extensions.Logging;

namespace Najm.GeoLocator.Shared.Logging.Extensions;

public static class LoggingExtensions
{
    public static IDisposable BeginCorrelationScope(this ILogger logger, string correlationId) =>
        logger.BeginScope(new Dictionary<string, object> { ["CorrelationId"] = correlationId });
}
