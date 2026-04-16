namespace Najm.GeoLocator.Shared.EventHub;

public interface IEventPublisher
{
    Task PublishAsync<T>(string hubName, T message, CancellationToken cancellationToken = default);
}
