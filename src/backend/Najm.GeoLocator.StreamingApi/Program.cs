using Microsoft.AspNetCore.SignalR;
using Microsoft.OpenApi;
using Najm.GeoLocator.Shared.Contracts.Events;
using Najm.GeoLocator.Shared.EventHub.Extensions;
using Najm.GeoLocator.StreamingApi.Hubs;
using Najm.GeoLocator.StreamingApi.Models;
using Najm.GeoLocator.StreamingApi.Services;

var builder = WebApplication.CreateBuilder(args);

// Configuration sources
builder.Configuration
    .AddJsonFile("appsettings.json", optional: true, reloadOnChange: true)
    .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.json", optional: true, reloadOnChange: true)
    .AddEnvironmentVariables();

// SignalR + Azure SignalR
builder.Services
    .AddSignalR(options =>
    {
        options.EnableDetailedErrors = true;
        options.KeepAliveInterval = TimeSpan.FromSeconds(15);
        options.ClientTimeoutInterval = TimeSpan.FromSeconds(30);
    })
    .AddJsonProtocol(options =>
    {
        options.PayloadSerializerOptions.PropertyNamingPolicy = null;
    })
    .AddAzureSignalR(options =>
    {
        // Reads from configuration key:
        // Azure:SignalR:ConnectionString
        options.ConnectionString = builder.Configuration["Azure:SignalR:ConnectionString"];
    });

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Najm GeoLocator Streaming API",
        Version = "v1"
    });
});

// Event Hub + services
builder.Services.AddGeoLocatorEventHub(builder.Configuration);
builder.Services.AddScoped<StreamingIngestionService>();
builder.Services.AddSingleton<SimulatorControlConnectionTracker>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("CorsPolicy", policy =>
    {
        policy
             .AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseSwagger();
app.UseSwaggerUI();
app.UseCors("CorsPolicy");
// Hub endpoint
app.MapHub<SurveyorLocationIngestionHub>("/hubs/surveyor-location");
app.MapHub<SimulatorControlHub>("/hubs/simulator-control");

// REST ingestion endpoints
app.MapPost("/api/streaming/surveyor-events",
    async (object request, StreamingIngestionService service, CancellationToken ct) =>
    {
        await service.PublishSurveyorEventAsync(request, ct);
        return Results.Accepted();
    })
    .WithTags("Streaming");

app.MapPost("/api/streaming/case-events",
    async (object request, StreamingIngestionService service, CancellationToken ct) =>
    {
        await service.PublishCaseEventAsync(request, ct);
        return Results.Accepted();
    })
    .WithTags("Streaming");

app.MapPost("/api/streaming/location-fallback",
    async (object request, StreamingIngestionService service, CancellationToken ct) =>
    {
        await service.PublishSurveyorLocationAsync(request, ct);
        return Results.Accepted();
    })
    .WithTags("Streaming");

app.MapGet("/api/simulator/actions/status",
    (SimulatorControlConnectionTracker tracker) =>
        Results.Ok(new { connectedSimulatorClients = tracker.ConnectedCount }))
    .WithTags("Simulator Control");

app.MapPost("/api/simulator/actions",
    async (
        SimulatorControlCommand command,
        IHubContext<SimulatorControlHub> hub,
        SimulatorControlConnectionTracker tracker,
        CancellationToken ct) =>
    {
        if (string.IsNullOrWhiteSpace(command.Action))
        {
            command.Action = ToSimulatorAction(command.EventType);
        }

        if (string.IsNullOrWhiteSpace(command.Action))
        {
            return Results.BadRequest(new { message = "Action is required." });
        }

        if (tracker.ConnectedCount == 0)
        {
            return Results.Problem(
                title: "No simulator client connected",
                detail: "Open the simulator page so it can receive and execute control commands.",
                statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        command.CommandId = string.IsNullOrWhiteSpace(command.CommandId)
            ? Guid.NewGuid().ToString("N")
            : command.CommandId;

        await hub.Clients
            .Group(SimulatorControlHub.GroupName)
            .SendAsync("SimulatorCommand", command, ct);

        return Results.Accepted(
            $"/api/simulator/actions/{command.CommandId}",
            new
            {
                command.CommandId,
                command.Action,
                connectedSimulatorClients = tracker.ConnectedCount
            });
    })
    .WithTags("Simulator Control");

app.Run();

static string ToSimulatorAction(string? eventType) => eventType switch
{
    EventTypes.CaseCreated or EventTypes.CaseUpdated => "createCase",
    EventTypes.CaseAssigned or EventTypes.CaseReassigned => "assignCase",
    EventTypes.CaseStatusChanged => "changeCaseStatus",
    EventTypes.SurveyorArrivedAtCase => "arriveCase",
    EventTypes.SurveyorCreated or EventTypes.SurveyorUpdated => "createSurveyor",
    EventTypes.SurveyorStatusChanged => "changeSurveyorStatus",
    _ => string.Empty
};
