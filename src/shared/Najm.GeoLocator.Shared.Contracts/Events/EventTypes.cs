namespace Najm.GeoLocator.Shared.Contracts.Events;

public static class EventTypes
{
    public const string SurveyorLocationUpdated = "SurveyorLocationUpdated";
    public const string SurveyorStatusChanged = "SurveyorStatusChanged";
    public const string SurveyorCreated = "SurveyorCreated";
    public const string SurveyorUpdated = "SurveyorUpdated";
    public const string SurveyorCaseAssigned = "SurveyorCaseAssigned";
    public const string SurveyorCaseUnassigned = "SurveyorCaseUnassigned";

    public const string CaseCreated = "CaseCreated";
    public const string CaseUpdated = "CaseUpdated";
    public const string CaseAssigned = "CaseAssigned";
    public const string CaseReassigned = "CaseReassigned";
    public const string CaseStatusChanged = "CaseStatusChanged";
    //public const string CaseClosed = "CaseClosed";
    public const string SurveyorArrivedAtCase = "SurveyorArrivedAtCase";
     
    public static IReadOnlyList<string> GetAllEventTypes()
    {
        return typeof(EventTypes)
                .GetFields(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Static)
                .Where(f => f.IsLiteral && !f.IsInitOnly && f.FieldType == typeof(string))
                .Select(f => (string)f.GetValue(null)!)
                .ToList(); 
    }
}
