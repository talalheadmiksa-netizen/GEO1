using System;
using System.Collections.Generic;
using System.Text;

namespace Najm.GeoLocator.Shared.Contracts.Dtos
{
    public class UserFilterRequest
    {
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 10;

        public string? Search { get; set; }
        public string? Role { get; set; }
        public bool? IsActive { get; set; }
    }
}
