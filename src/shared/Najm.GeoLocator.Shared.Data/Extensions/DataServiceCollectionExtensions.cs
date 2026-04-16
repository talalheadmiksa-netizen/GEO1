using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection; 

namespace Najm.GeoLocator.Shared.Data.Extensions;

public static class DataServiceCollectionExtensions
{
    public static IServiceCollection AddGeoLocatorData(this IServiceCollection services, IConfiguration configuration)
    {  
        var connectionString = configuration.GetConnectionString("Sql");
        //var connectionString = configuration.GetSection("Sql").Get<SqlOptions>()?.ConnectionString
        //                       ?? configuration.GetConnectionString("Sql")
        //                       ?? "Server=(localdb)\\MSSQLLocalDB;Database=NajmGeoLocatorPoc;Trusted_Connection=True;TrustServerCertificate=True;";

        services.AddDbContext<GeoLocatorDbContext>(options =>
            options.UseSqlServer(connectionString));

        return services;
    }
}
