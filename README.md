# Najm.GeoLocator.Poc

End-to-end POC solution for the Najm GeoLocator scenario.

## What is included

- Angular SPA for the operational UI
- Business REST API
- Streaming/Ingestion API + simulator
- Azure Functions processing layer
- Shared libraries for:
  - Event Hub
  - Redis
  - SignalR
  - Contracts
  - Domain logic
  - Data access
  - Configuration
  - Logging
- Tests skeleton
- Deployment notes

## Important note

This repository was generated as a comprehensive implementation starter. The current container does **not** include the .NET SDK, so I could not compile or run the solution here. The code and project structure are prepared so you can open them in Visual Studio and continue the build-out there.

## Recommended runtime baseline

- .NET 10 for ASP.NET Core projects
- Azure Functions .NET isolated worker model
- Azure App Service for Business API and Streaming API
- Azure Functions for processing/notification/audit/metrics
- Azure Event Hubs
- Azure SignalR Service
- Azure SQL Database
- Azure Managed Redis
- Google Maps in Angular UI

## High-level flow

Simulator / device / UI
→ Streaming API / Business API
→ Event Hubs
→ Azure Functions
→ SQL + Redis
→ SignalR
→ Angular UI

## Next steps after opening in Visual Studio

1. Restore NuGet packages
2. Set connection strings and options in `appsettings.*.json`
3. Create SQL migrations
4. Configure Event Hubs / Redis / SignalR / Google Maps
5. Build Angular app
6. Publish Angular assets into hosting target or run separately during development
7. Run the simulator and UI together for end-to-end validation
