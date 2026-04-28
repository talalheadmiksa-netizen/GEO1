using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Najm.GeoLocator.Shared.Data.Entities;
using Najm.GeoLocator.Shared.Data.Entities.Location;
using Najm.GeoLocator.Shared.Data.Models;

namespace Najm.GeoLocator.Shared.Data;

public class GeoLocatorDbContext(DbContextOptions<GeoLocatorDbContext> options)
    : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<CaseEntity> Cases => Set<CaseEntity>();
    public DbSet<ReassignmentLog> ReassignmentLogs => Set<ReassignmentLog>();
    public DbSet<SurveyorEntity> Surveyors => Set<SurveyorEntity>();
    public DbSet<DashboardMetricEntity> DashboardMetrics => Set<DashboardMetricEntity>();
    public DbSet<AuditTrailEntity> AuditTrail => Set<AuditTrailEntity>();
    public DbSet<City> Cities => Set<City>();
    public DbSet<Zone> Zones => Set<Zone>();
    public DbSet<Subzone> Subzones => Set<Subzone>();
    public DbSet<UserGeoLocatorFilter> UserGeoLocatorFilters => Set<UserGeoLocatorFilter>();



    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<SurveyorEntity>(entity =>
        {
            entity.HasKey(x => x.Id);
        });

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




        modelBuilder.Entity<ApplicationUser>(entity =>
        {
            entity.Property(x => x.FullName).HasMaxLength(200).IsRequired();
            entity.Property(x => x.IsActive).HasDefaultValue(true);
        });

        modelBuilder.Entity<UserGeoLocatorFilter>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.UserId).HasMaxLength(450).IsRequired();
            entity.Property(x => x.CaseType).HasMaxLength(50);
            entity.Property(x => x.SurveyorStatus).HasMaxLength(50);
            entity.HasIndex(x => x.UserId).IsUnique();
            entity.HasOne<ApplicationUser>()
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });







    }
}

public class GeoLocatorDbContextFactory
    : IDesignTimeDbContextFactory<GeoLocatorDbContext>
{
    public GeoLocatorDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<GeoLocatorDbContext>();

        optionsBuilder.UseSqlServer(
            "Server=DESKTOP-U14E1KD;Database=Najm-POC;Trusted_Connection=True;TrustServerCertificate=True;"

            //    //"Sql": "Server=DESKTOP-U14E1KD;Database=Najm-POC;Trusted_Connection=True;TrustServerCertificate=True;"


            );

        return new GeoLocatorDbContext(optionsBuilder.Options);
    }
}