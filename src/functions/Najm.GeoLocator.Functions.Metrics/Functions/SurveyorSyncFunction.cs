using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace Najm.GeoLocator.Functions.Metrics.Functions;

public class SurveyorSyncFunction
{
    private readonly ISurveyorSyncService _syncService;
    private readonly ILogger<SurveyorSyncFunction> _logger;

    public SurveyorSyncFunction(
        ISurveyorSyncService syncService,
        ILogger<SurveyorSyncFunction> logger)
    {
        _syncService = syncService;
        _logger = logger;
    }

    [Function("SurveyorSyncFunction")]
    public async Task Run(
        [TimerTrigger("%Schedules:Surveyors%")] TimerInfo timerInfo,
        CancellationToken cancellationToken)
    {
        _logger.LogInformation("Surveyor sync started at {time}", DateTime.UtcNow);

        try
        {
            var result = await _syncService.SyncAsync(cancellationToken);

            _logger.LogInformation(
                "Surveyor sync completed. Total={Total} Updated={Updated} Skipped={Skipped}",
                result.Total, result.Updated, result.Skipped);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Surveyor sync failed");
        }
    }
}