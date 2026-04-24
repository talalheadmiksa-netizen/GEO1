using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Najm.GeoLocator.Functions.Metrics.Services;

namespace Najm.GeoLocator.Functions.Metrics.Functions;

public class SurveyorLocationSyncFunction
{
    private readonly SurveyorLocationSyncService _syncService;
    private readonly ILogger<SurveyorLocationSyncFunction> _logger;

    public SurveyorLocationSyncFunction(SurveyorLocationSyncService syncService, ILogger<SurveyorLocationSyncFunction> logger)
    {
        _syncService = syncService;
        _logger = logger;
    }

    [Function("SurveyorLocationSyncFunction")]
    public async Task Run([TimerTrigger("%Timer:SurveyorSyncSchedule%")] TimerInfo timerInfo, CancellationToken cancellationToken)
    {
        _logger.LogInformation("SurveyorLocationSyncFunction started at {Now}", DateTime.UtcNow);
        try
        {
            var result = await _syncService.SyncAsync(cancellationToken);
            _logger.LogInformation("Surveyor location sync completed. Total={Total} Updated={Updated} Skipped={Skipped}", result.Total, result.Updated, result.Skipped);

            if (result.Errors.Count > 0)
            {
                foreach (var e in result.Errors)
                    _logger.LogWarning("Surveyor sync error: {Error}", e);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled error in SurveyorLocationSyncFunction");
        }
        finally
        {
            _logger.LogInformation("SurveyorLocationSyncFunction finished at {Now}", DateTime.UtcNow);
        }
    }
}
