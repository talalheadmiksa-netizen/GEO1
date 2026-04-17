namespace Najm.GeoLocator.Shared.Contracts.Dtos
{
    public class CityDto
    {
        public int Id { get; set; }
        public string? ArabicName { get; set; }
        public string? EnglishName { get; set; }
        public string? ShortName { get; set; }   
    }

    public class ZoneDto
    {
        public int Id { get; set; }
        public string? ArabicName { get; set; }
        public string? EnglishName { get; set; }   
    }

    public class SubzoneDto
    {
        public int Id { get; set; }
        public string? ArabicName { get; set; }
        public string? EnglishName { get; set; }  
    }
}
