using System.Text.Json;

namespace Najm.GeoLocator.StreamingApi.Models;

public class SimulatorControlCommand
{
    public string CommandId { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string? EventType { get; set; }
    public string? EntityType { get; set; }
    public string? EntityId { get; set; }
    public string? CaseId { get; set; }
    public string? SurveyorId { get; set; }
    public int? Status { get; set; }
    public int? CaseStatus { get; set; }
    public int? SurveyorStatus { get; set; }
    public int? Count { get; set; }
    public string? ReasonCode { get; set; }
    public string? ReasonText { get; set; }
    public JsonElement? Payload { get; set; }
}
