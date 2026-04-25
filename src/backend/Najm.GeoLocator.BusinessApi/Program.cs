using Najm.GeoLocator.BusinessApi.Endpoints;
using Najm.GeoLocator.BusinessApi.Hubs;
using Najm.GeoLocator.Shared.Service.Interface;
using Najm.GeoLocator.Shared.Data.Extensions;
using Najm.GeoLocator.Shared.Domain.Services;
using Najm.GeoLocator.Shared.EventHub.Extensions;
using Najm.GeoLocator.Shared.Redis.Extensions;
using System.Text.Json;
using System.Text.Json.Serialization;
using Najm.GeoLocator.Shared.Service.Implementation;
using Najm.GeoLocator.Shared.Configuration.Options;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSignalR().AddAzureSignalR();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddGeoLocatorData(builder.Configuration);
builder.Services.AddGeoLocatorRedis(builder.Configuration);
builder.Services.AddGeoLocatorEventHub(builder.Configuration);

builder.Services.AddScoped<DashboardQueryService>();
builder.Services.AddScoped<MapQueryService>();
builder.Services.AddScoped<ILookupLocationService, LookupLocationService>();
builder.Services.AddScoped<ISurveyorMapService, SurveyorMapService>();
builder.Services.AddScoped<ICaseMapService, CaseMapService>();
builder.Services.AddScoped<ICaseSyncService, CaseSyncService>();
builder.Services.AddScoped<ISurveyorSyncService, SurveyorSyncService>();
builder.Services.AddSingleton<DashboardMetricsCalculator>();
builder.Services.Configure<SyncSettingsOptions>(builder.Configuration.GetSection("SyncSettings"));
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(
        new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false)
    );
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("CorsPolicy", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:4200",
                "https://ambitious-stone-0640da303-preview.westeurope.7.azurestaticapps.net")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});
var app = builder.Build();
app.UseCors("CorsPolicy");
app.UseSwagger();
app.UseSwaggerUI();

app.MapCaseEndpoints();
app.MapSurveyorEndpoints();
app.MapTestEndpoints();
app.MapDashboardEndpoints();
app.MapMapEndpoints();
app.MapLookupLocationEndpoints();
app.MapHub<GeoLocator>("/hubs/geolocator");

app.Run();
