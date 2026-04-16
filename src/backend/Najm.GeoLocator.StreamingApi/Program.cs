using Microsoft.AspNetCore.SignalR;
using Microsoft.OpenApi;
using Najm.GeoLocator.Shared.EventHub.Extensions;
using Najm.GeoLocator.StreamingApi.Hubs;
using Najm.GeoLocator.StreamingApi.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSignalR();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Najm GeoLocator Streaming API", Version = "v1" });
});

builder.Services.AddGeoLocatorEventHub(builder.Configuration);
builder.Services.AddScoped<StreamingIngestionService>();

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseSwagger();
app.UseSwaggerUI();

app.MapHub<SurveyorLocationIngestionHub>("/hubs/ingestion/surveyor-location");

app.MapPost("/api/streaming/surveyor-events", async (object request, StreamingIngestionService service, CancellationToken ct) =>
{
    await service.PublishSurveyorEventAsync(request, ct);
    return Results.Accepted();
}).WithTags("Streaming");

app.MapPost("/api/streaming/case-events", async (object request, StreamingIngestionService service, CancellationToken ct) =>
{
    await service.PublishCaseEventAsync(request, ct);
    return Results.Accepted();
}).WithTags("Streaming");

app.MapPost("/api/streaming/location-fallback", async (object request, StreamingIngestionService service, CancellationToken ct) =>
{
    await service.PublishSurveyorLocationAsync(request, ct);
    return Results.Accepted();
}).WithTags("Streaming");

app.Run();
app.Run();
