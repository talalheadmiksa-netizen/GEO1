using Najm.GeoLocator.Shared.Contracts.Enums;

namespace Najm.GeoLocator.Shared.Contracts.Dtos
{
    public class AuditTrailFilterRequest
    { 
        public string? EntityId { get; set; }
        public int EntityType { get; set; } = (int)AuditEntityType.SurveyorEntity;
        public string? EventType { get; set; } 
        public DateTime? FromUtc { get; set; } 
        public DateTime? ToUtc { get; set; }

    } 

    public class AuditTrailDto
    { 
        public long Id { get; set; }
        public string EventType { get; set; } = string.Empty;
        public string EntityId { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty;
        public string? PerformedBy { get; set; }
        public DateTime PerformedAtUtc { get; set; }
        public string? Description { get; set; }
        public object? DataJson { get; set; }
    }

    public class AuditTrailResponseDto
    { 
        public List<AuditTrailDto>? AuditTrailLogs { get; set; }
        public SummaryAuditTrailDto? Summary { get; set; }
    }

    public class SummaryAuditTrailDto
    {
        public string Entity { get; set; } = string.Empty;
        public string CurrentStatus { get; set; } = string.Empty;
        public int TotalEvents { get; set; }
        public string FirstEvent { get; set; } = string.Empty;
        public string LastEvent { get; set; } = string.Empty;
    }
}
