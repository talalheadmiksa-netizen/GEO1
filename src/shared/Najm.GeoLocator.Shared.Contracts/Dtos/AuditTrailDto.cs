using Najm.GeoLocator.Shared.Core.Results;
using System;
using System.Collections.Generic;
using System.Text;

namespace Najm.GeoLocator.Shared.Contracts.Dtos
{
    public class AuditTrailFilterRequest : PaginationRequest
    {
        public string? Search { get; set; } 
    }

    public class AuditTrailDto
    {
        public long Id { get; set; }
        public string AuditType { get; set; } = string.Empty;
        public string EntityId { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty;
        public string? PerformedBy { get; set; }
        public DateTime PerformedAtUtc { get; set; }
        public string? Description { get; set; }
        public string? DataJson { get; set; }
    }

    public class AuditTrailResponseDto
    {
        public long Id { get; set; }
        public string AuditType { get; set; } = string.Empty;
        public string EntityId { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty;
        public string? PerformedBy { get; set; }
        public DateTime PerformedAtUtc { get; set; }
        public string? Description { get; set; }
        public string? DataJson { get; set; }
    }
}
