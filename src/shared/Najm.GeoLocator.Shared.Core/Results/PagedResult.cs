namespace Najm.GeoLocator.Shared.Core.Results
{
    public class PaginationRequest
    {
        public int PageNumber { get; set; }
        public int PageSize { get; set; } 
    }

    public class PagedResult<T>
    {
        public int TotalCount { get; set; }
        public List<T> Items { get; set; }
    }


}
