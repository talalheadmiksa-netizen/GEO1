using Microsoft.EntityFrameworkCore;
using Najm.GeoLocator.Shared.Data.Entities;

namespace Najm.GeoLocator.Shared.Data;

public class GeoLocatorDbContext(DbContextOptions<GeoLocatorDbContext> options) : DbContext(options)
{
    public DbSet<CaseEntity> Cases => Set<CaseEntity>();
    public DbSet<SurveyorEntity> Surveyors => Set<SurveyorEntity>();
    public DbSet<DashboardMetricEntity> DashboardMetrics => Set<DashboardMetricEntity>();
    public DbSet<AuditTrailEntity> AuditTrail => Set<AuditTrailEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<CaseEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<CaseEntity>().HasIndex(x => x.CaseNumber).IsUnique();
        modelBuilder.Entity<SurveyorEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<AuditTrailEntity>().HasKey(x => x.Id);
        modelBuilder.Entity<DashboardMetricEntity>().HasKey(x => x.Id);
    }
}
