namespace Najm.GeoLocator.Shared.Contracts.Dtos;

public class LookupDto<T>
{
   public required T Id { get; set; }
    public required string Name { get; set; } 
}