using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Data.Entities.Location;

namespace Najm.GeoLocator.Shared.Data;

public class GeoLocatorDbContext(DbContextOptions<GeoLocatorDbContext> options) : DbContext(options)
{
    public DbSet<CaseEntity> Cases => Set<CaseEntity>();
    public DbSet<SurveyorEntity> Surveyors => Set<SurveyorEntity>();
    public DbSet<DashboardMetricEntity> DashboardMetrics => Set<DashboardMetricEntity>();
    public DbSet<AuditTrailEntity> AuditTrail => Set<AuditTrailEntity>();
    public DbSet<City> Cities => Set<City>();
    public DbSet<Zone> Zones => Set<Zone>();
    public DbSet<Subzone> Subzones => Set<Subzone>(); 

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<CaseEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<CaseEntity>().HasIndex(x => x.CaseNumber).IsUnique();
        modelBuilder.Entity<SurveyorEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<AuditTrailEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<DashboardMetricEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<City>().HasKey(x => x.Id);
        modelBuilder.Entity<Zone>().HasKey(x => x.Id);
        modelBuilder.Entity<Subzone>().HasKey(x => x.Id);
    }
}


public class GeoLocatorDbContextFactory
    : IDesignTimeDbContextFactory<GeoLocatorDbContext>
{
    public GeoLocatorDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<GeoLocatorDbContext>();

        optionsBuilder.UseSqlServer( "Server=tcp:najm-poc-db-server.database.windows.net,1433;Initial Catalog=Najem-POC;Persist Security Info=False;User ID=devadmin;Password=P@ssw0rd2026;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;");

        return new GeoLocatorDbContext(optionsBuilder.Options);
    }
}
