using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Data.Entities.Location;

namespace Najm.GeoLocator.Shared.Data;

public class GeoLocatorDbContext(DbContextOptions<GeoLocatorDbContext> options) : DbContext(options)
{
    public DbSet<CaseEntity> Cases => Set<CaseEntity>();
    public DbSet<ReassignmentLog> ReassignmentLogs => Set<ReassignmentLog>(); 
    public DbSet<SurveyorEntity> Surveyors => Set<SurveyorEntity>();
    public DbSet<DashboardMetricEntity> DashboardMetrics => Set<DashboardMetricEntity>();
    public DbSet<AuditTrailEntity> AuditTrail => Set<AuditTrailEntity>();
    public DbSet<City> Cities => Set<City>();
    public DbSet<Zone> Zones => Set<Zone>();
    public DbSet<Subzone> Subzones => Set<Subzone>(); 

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<SurveyorEntity>(entity =>
        {
            entity.HasKey(x => x.Id);
        });

        //Later we sprate these Configs 
        modelBuilder.Entity<CaseEntity>(entity =>
        {
            entity.HasKey(x => x.Id);

            entity.HasIndex(x => x.CaseNumber)
                  .IsUnique();

            entity.HasOne(c => c.Surveyor)
                  .WithMany(s => s.Cases)
                  .HasForeignKey(c => c.AssignedSurveyorId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ReassignmentLog>(entity =>
        {
            entity.HasKey(x => x.Id); 

            entity.HasOne(c => c.Case)
                  .WithMany(s => s.ReassignmentLogs)
                  .HasForeignKey(c => c.CaseId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
        
        modelBuilder.Entity<AuditTrailEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<DashboardMetricEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<City>().HasKey(x => x.Id);
        modelBuilder.Entity<Zone>().HasKey(x => x.Id);
        modelBuilder.Entity<Subzone>().HasKey(x => x.Id);

    }
}


//Later we remove this Factory, not needed and make it Dynamic from appsettings
public class GeoLocatorDbContextFactory
    : IDesignTimeDbContextFactory<GeoLocatorDbContext>
{
    public GeoLocatorDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<GeoLocatorDbContext>();

        optionsBuilder.UseSqlServer("Server=tcp:najm-poc-db-server.database.windows.net,1433;Initial Catalog=Najem-POC;Persist Security Info=False;User ID=devadmin;Password=P@ssw0rd2026;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;");




           // "Server=tcp:najm-poc-db-server.database.windows.net,1433;Initial Catalog=Najem-POC;Persist Security Info=False;User ID=devadmin;Password=P@ssw0rd2026;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;"

        return new GeoLocatorDbContext(optionsBuilder.Options);
    }
}
