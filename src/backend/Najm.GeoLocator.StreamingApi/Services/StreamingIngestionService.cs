using Najm.GeoLocator.Shared.EventHub;

namespace Najm.GeoLocator.StreamingApi.Services;

public class StreamingIngestionService(
    EventHubNames hubNames,
    IEventPublisher eventPublisher)
{
    public Task PublishSurveyorLocationAsync(object request, CancellationToken cancellationToken)
        => eventPublisher.PublishAsync(hubNames.SurveyorLocation, request, cancellationToken);

    public Task PublishSurveyorEventAsync(object request, CancellationToken cancellationToken)
        => eventPublisher.PublishAsync(hubNames.SurveyorEvent, request, cancellationToken);

    public Task PublishCaseEventAsync(object request, CancellationToken cancellationToken)
        => eventPublisher.PublishAsync(hubNames.CaseEvent, request, cancellationToken);
}
