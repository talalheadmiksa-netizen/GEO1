using System;
using System.Collections.Generic;
using System.Text;

namespace Najm.GeoLocator.Shared.Service.Model
{
    public class SurveyorSyncResult
    {
        public int Total { get; set; }
        public int Updated { get; set; }
        public int Skipped { get; set; }
        public List<string> Errors { get; set; } = new();
    }
    public class CaseSyncResult
    {
        public int Total { get; set; }
        public int Updated { get; set; }
        public int Skipped { get; set; }
        public List<string> Errors { get; set; } = new();
    }
}
