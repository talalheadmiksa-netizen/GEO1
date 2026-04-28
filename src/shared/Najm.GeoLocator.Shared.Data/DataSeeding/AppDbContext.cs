//using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
//using Microsoft.EntityFrameworkCore;
//using Najm.GeoLocator.Shared.Data.Models;

//namespace Najm.GeoLocator.Shared.Data.Data;

//public sealed class AppDbContext : IdentityDbContext<ApplicationUser>
//{
//    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
//    {
//    }

//    public DbSet<UserGeoLocatorFilter> UserGeoLocatorFilters => Set<UserGeoLocatorFilter>();

//    protected override void OnModelCreating(ModelBuilder builder)
//    {
//        base.OnModelCreating(builder);

//        builder.Entity<ApplicationUser>(entity =>
//        {
//            entity.Property(x => x.FullName).HasMaxLength(200).IsRequired();
//            entity.Property(x => x.IsActive).HasDefaultValue(true);
//        });

//        builder.Entity<UserGeoLocatorFilter>(entity =>
//        {
//            entity.HasKey(x => x.Id);
//            entity.Property(x => x.UserId).HasMaxLength(450).IsRequired();
//            entity.Property(x => x.CaseType).HasMaxLength(50);
//            entity.Property(x => x.SurveyorStatus).HasMaxLength(50);
//            entity.HasIndex(x => x.UserId).IsUnique();
//            entity.HasOne<ApplicationUser>()
//                .WithMany()
//                .HasForeignKey(x => x.UserId)
//                .OnDelete(DeleteBehavior.Cascade);
//        });
//    }
//}
