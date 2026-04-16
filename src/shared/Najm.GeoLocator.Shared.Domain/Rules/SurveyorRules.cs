using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Domain.Rules;

public static class SurveyorRules
{
    public static bool IsAssignable(SurveyorStatus status) => status == SurveyorStatus.Active;
}
