using Najm.GeoLocator.Shared.Utilities.Geo;

namespace Najm.GeoLocator.Shared.Domain.Services;

public class SurveyorArrivalDetector
{
    private const double ArrivalThresholdMeters = 60;

    public bool HasArrived(double surveyorLat, double surveyorLng, double caseLat, double caseLng)
        => GeoMath.DistanceMeters(surveyorLat, surveyorLng, caseLat, caseLng) <= ArrivalThresholdMeters;
}
