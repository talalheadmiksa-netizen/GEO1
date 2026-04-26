using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Najm.GeoLocator.BusinessApi.Data;
using Najm.GeoLocator.BusinessApi.Endpoints;
using Najm.GeoLocator.BusinessApi.Hubs;
using Najm.GeoLocator.BusinessApi.Services;
using Najm.GeoLocator.Shared.Configuration.Options;
using Najm.GeoLocator.Shared.Data;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.Data.Models;
using Najm.GeoLocator.Shared.Domain.Services;
using Najm.GeoLocator.Shared.EventHub.Extensions;
using Najm.GeoLocator.Shared.Redis.Extensions;
using Najm.GeoLocator.Shared.Service.Implementation;
using Najm.GeoLocator.Shared.Service.Interface;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// SignalR
// For local POC use AddSignalR only.
// If Azure SignalR is configured and package exists, use AddAzureSignalR().
builder.Services.AddSignalR();
// builder.Services.AddSignalR().AddAzureSignalR();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Najm GeoLocator API",
        Version = "v1"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header. Example: Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
{
    {
        new OpenApiSecuritySchemeReference("Bearer", document),
        new List<string>()
    }
});
});

// Existing project registrations
builder.Services.AddGeoLocatorData(builder.Configuration);
builder.Services.AddGeoLocatorRedis(builder.Configuration);
builder.Services.AddGeoLocatorEventHub(builder.Configuration);

// Identity + JWT
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.Password.RequiredLength = 8;
    options.Password.RequireDigit = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireUppercase = true;
    options.Password.RequireNonAlphanumeric = false;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<GeoLocatorDbContext>()
.AddDefaultTokenProviders();

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Jwt:Key is missing.");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;

    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,

        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],

        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey)),

        ClockSkew = TimeSpan.FromMinutes(1)
    };
});

builder.Services.AddAuthorization();

builder.Services.AddScoped<ITokenService, TokenService>();

// Existing services
builder.Services.AddScoped<DashboardQueryService>();
builder.Services.AddScoped<MapQueryService>();
builder.Services.AddScoped<ILookupLocationService, LookupLocationService>();
builder.Services.AddScoped<ISurveyorMapService, SurveyorMapService>();
builder.Services.AddScoped<ICaseMapService, CaseMapService>();
builder.Services.AddScoped<ICaseSyncService, CaseSyncService>();
builder.Services.AddScoped<ISurveyorSyncService, SurveyorSyncService>();
builder.Services.AddSingleton<DashboardMetricsCalculator>();

builder.Services.Configure<SyncSettingsOptions>(
    builder.Configuration.GetSection("SyncSettings"));

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(
        new JsonStringEnumConverter(
            JsonNamingPolicy.CamelCase,
            allowIntegerValues: false
        )
    );
});

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("CorsPolicy", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:4200",
                "https://ambitious-stone-0640da303-preview.westeurope.7.azurestaticapps.net"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

app.UseCors("CorsPolicy");

app.UseSwagger();
app.UseSwaggerUI();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Existing minimal API endpoints
app.MapCaseEndpoints();
app.MapSurveyorEndpoints();
app.MapTestEndpoints();
app.MapDashboardEndpoints();
app.MapMapEndpoints();
app.MapLookupLocationEndpoints();

// SignalR Hub
app.MapHub<GeoLocator>("/hubs/geolocator");

// Seed Admin/ViewUser roles and default admin
await DbSeeder.SeedIdentityAsync(app.Services);

app.Run();