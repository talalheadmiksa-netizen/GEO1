using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Domain.Rules;

public static class CaseRules
{
    public static bool CanAssign(CaseStatus status) => status == CaseStatus.Registered || status == CaseStatus.Assigned;
    public static bool CanArrive(CaseStatus status) => status == CaseStatus.Assigned;
    public static bool CanClose(CaseStatus status) => status == CaseStatus.Arrived;
}
