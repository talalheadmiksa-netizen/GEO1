using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace Najm.GeoLocator.Functions.Metrics.Functions
{
    public class CaseSyncFunction
    {
        private readonly ICaseSyncService _syncService;
        private readonly ILogger<CaseSyncFunction> _logger;

        public CaseSyncFunction(
            ICaseSyncService syncService,
            ILogger<CaseSyncFunction> logger)
        {
            _syncService = syncService;
            _logger = logger;
        }

        [Function("CaseSyncFunction")]
        public async Task Run(
            [TimerTrigger("%Schedules:Cases%")] TimerInfo timer,
            CancellationToken cancellationToken)
        {
            _logger.LogInformation("Case sync started at {Time}", DateTime.UtcNow);

            try
            {
                var result = await _syncService.SyncAsync(cancellationToken);

                _logger.LogInformation(
                    "Case sync completed. Total={Total}, Updated={Updated}, Skipped={Skipped}",
                    result.Total,
                    result.Updated,
                    result.Skipped);

                if (result.Errors.Count > 0)
                {
                    foreach (var error in result.Errors)
                        _logger.LogWarning("Case sync error: {Error}", error);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unhandled error in CaseSyncFunction");
            }

            _logger.LogInformation("Case sync finished at {Time}", DateTime.UtcNow);
        }
    }
}