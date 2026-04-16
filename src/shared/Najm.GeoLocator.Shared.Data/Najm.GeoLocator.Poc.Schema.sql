/*
    Najm GeoLocator POC - Azure SQL Schema v1
    Target: Azure SQL Database / SQL Server
    Notes:
    - Creates core operational tables for the POC.
    - Uses Azure SQL compatible T-SQL.
    - Keeps SQL as system-of-record; Redis remains the runtime read model.
*/

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/*==============================================================
  Safety / Idempotency helpers
==============================================================*/
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'dbo')
    EXEC('CREATE SCHEMA dbo');
GO

/*==============================================================
  Lookup Tables
==============================================================*/
IF OBJECT_ID('dbo.Cities', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Cities
    (
        CityId               INT IDENTITY(1,1) NOT NULL,
        CityArabicName       NVARCHAR(200)     NOT NULL,
        CityEnglishName      NVARCHAR(200)     NOT NULL,
        CityShortName        NVARCHAR(50)      NULL,
        CountryCode          NVARCHAR(10)      NOT NULL CONSTRAINT DF_Cities_CountryCode DEFAULT ('JO'),
        IsActive             BIT               NOT NULL CONSTRAINT DF_Cities_IsActive DEFAULT (1),
        CreatedAtUtc         DATETIME2(3)      NOT NULL CONSTRAINT DF_Cities_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc         DATETIME2(3)      NULL,
        CONSTRAINT PK_Cities PRIMARY KEY CLUSTERED (CityId)
    );
END
GO

IF OBJECT_ID('dbo.Zones', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Zones
    (
        ZoneId               INT IDENTITY(1,1) NOT NULL,
        CityId               INT               NOT NULL,
        ZoneArabicName       NVARCHAR(200)     NOT NULL,
        ZoneEnglishName      NVARCHAR(200)     NOT NULL,
        IsActive             BIT               NOT NULL CONSTRAINT DF_Zones_IsActive DEFAULT (1),
        CreatedAtUtc         DATETIME2(3)      NOT NULL CONSTRAINT DF_Zones_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc         DATETIME2(3)      NULL,
        CONSTRAINT PK_Zones PRIMARY KEY CLUSTERED (ZoneId),
        CONSTRAINT FK_Zones_Cities FOREIGN KEY (CityId) REFERENCES dbo.Cities(CityId)
    );
END
GO

IF OBJECT_ID('dbo.Subzones', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Subzones
    (
        SubzoneId            INT IDENTITY(1,1) NOT NULL,
        ZoneId               INT               NOT NULL,
        SubzoneArabicName    NVARCHAR(200)     NOT NULL,
        SubzoneEnglishName   NVARCHAR(200)     NOT NULL,
        IsActive             BIT               NOT NULL CONSTRAINT DF_Subzones_IsActive DEFAULT (1),
        CreatedAtUtc         DATETIME2(3)      NOT NULL CONSTRAINT DF_Subzones_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc         DATETIME2(3)      NULL,
        CONSTRAINT PK_Subzones PRIMARY KEY CLUSTERED (SubzoneId),
        CONSTRAINT FK_Subzones_Zones FOREIGN KEY (ZoneId) REFERENCES dbo.Zones(ZoneId)
    );
END
GO

/*==============================================================
  Core Operational Tables
==============================================================*/
IF OBJECT_ID('dbo.Surveyors', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Surveyors
    (
        SurveyorId                   BIGINT IDENTITY(1,1) NOT NULL,
        SurveyorCode                 NVARCHAR(50)         NOT NULL,
        ExternalSurveyorId           NVARCHAR(100)        NULL,
        FullName                     NVARCHAR(200)        NOT NULL,
        MobileNumber                 NVARCHAR(50)         NULL,
        VehicleType                  NVARCHAR(50)         NOT NULL CONSTRAINT DF_Surveyors_VehicleType DEFAULT ('Car'),
        StatusCode                   NVARCHAR(50)         NOT NULL CONSTRAINT DF_Surveyors_StatusCode DEFAULT ('Active'),
        IsAvailableForAssignment     BIT                  NOT NULL CONSTRAINT DF_Surveyors_IsAvailable DEFAULT (1),
        CurrentAssignedCaseCount     INT                  NOT NULL CONSTRAINT DF_Surveyors_CurrentAssignedCaseCount DEFAULT (0),
        CityId                       INT                  NULL,
        ZoneId                       INT                  NULL,
        SubzoneId                    INT                  NULL,
        LastKnownLatitude            DECIMAL(10,7)        NULL,
        LastKnownLongitude           DECIMAL(10,7)        NULL,
        LastLocationUpdateUtc        DATETIME2(3)         NULL,
        LastStatusChangeUtc          DATETIME2(3)         NULL,
        IsActive                     BIT                  NOT NULL CONSTRAINT DF_Surveyors_IsActive DEFAULT (1),
        CreatedAtUtc                 DATETIME2(3)         NOT NULL CONSTRAINT DF_Surveyors_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc                 DATETIME2(3)         NULL,
        CONSTRAINT PK_Surveyors PRIMARY KEY CLUSTERED (SurveyorId),
        CONSTRAINT UQ_Surveyors_SurveyorCode UNIQUE (SurveyorCode),
        CONSTRAINT FK_Surveyors_Cities FOREIGN KEY (CityId) REFERENCES dbo.Cities(CityId),
        CONSTRAINT FK_Surveyors_Zones FOREIGN KEY (ZoneId) REFERENCES dbo.Zones(ZoneId),
        CONSTRAINT FK_Surveyors_Subzones FOREIGN KEY (SubzoneId) REFERENCES dbo.Subzones(SubzoneId)
    );
END
GO

IF OBJECT_ID('dbo.Cases', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Cases
    (
        CaseId                        BIGINT IDENTITY(1,1) NOT NULL,
        CaseNumber                    NVARCHAR(50)         NOT NULL,
        ExternalCaseId                NVARCHAR(100)        NULL,
        CaseTypeCode                  NVARCHAR(50)         NOT NULL CONSTRAINT DF_Cases_CaseTypeCode DEFAULT ('Normal'),
        StatusCode                    NVARCHAR(50)         NOT NULL CONSTRAINT DF_Cases_StatusCode DEFAULT ('Registered'),
        PriorityCode                  NVARCHAR(50)         NULL,
        AccidentLatitude              DECIMAL(10,7)        NOT NULL,
        AccidentLongitude             DECIMAL(10,7)        NOT NULL,
        CityId                        INT                  NULL,
        ZoneId                        INT                  NULL,
        SubzoneId                     INT                  NULL,
        RegisteredAtUtc               DATETIME2(3)         NOT NULL,
        AssignmentTimeUtc             DATETIME2(3)         NULL,
        ArrivalTimeUtc                DATETIME2(3)         NULL,
        ClosedAtUtc                   DATETIME2(3)         NULL,
        AssignedSurveyorId            BIGINT               NULL,
        EstimatedResponseTimeSeconds  INT                  NULL,
        IsDuplicate                   BIT                  NOT NULL CONSTRAINT DF_Cases_IsDuplicate DEFAULT (0),
        IsRejected                    BIT                  NOT NULL CONSTRAINT DF_Cases_IsRejected DEFAULT (0),
        IsClosed                      BIT                  NOT NULL CONSTRAINT DF_Cases_IsClosed DEFAULT (0),
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_Cases_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc                  DATETIME2(3)         NULL,
        CONSTRAINT PK_Cases PRIMARY KEY CLUSTERED (CaseId),
        CONSTRAINT UQ_Cases_CaseNumber UNIQUE (CaseNumber),
        CONSTRAINT FK_Cases_Cities FOREIGN KEY (CityId) REFERENCES dbo.Cities(CityId),
        CONSTRAINT FK_Cases_Zones FOREIGN KEY (ZoneId) REFERENCES dbo.Zones(ZoneId),
        CONSTRAINT FK_Cases_Subzones FOREIGN KEY (SubzoneId) REFERENCES dbo.Subzones(SubzoneId),
        CONSTRAINT FK_Cases_AssignedSurveyor FOREIGN KEY (AssignedSurveyorId) REFERENCES dbo.Surveyors(SurveyorId)
    );
END
GO

IF OBJECT_ID('dbo.CaseAssignments', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CaseAssignments
    (
        CaseAssignmentId              BIGINT IDENTITY(1,1) NOT NULL,
        CaseId                        BIGINT               NOT NULL,
        SurveyorId                    BIGINT               NOT NULL,
        AssignmentTypeCode            NVARCHAR(50)         NOT NULL CONSTRAINT DF_CaseAssignments_AssignmentTypeCode DEFAULT ('Assigned'),
        AssignedAtUtc                 DATETIME2(3)         NOT NULL,
        UnassignedAtUtc               DATETIME2(3)         NULL,
        ReassignmentReasonCode        NVARCHAR(100)        NULL,
        IsCurrent                     BIT                  NOT NULL CONSTRAINT DF_CaseAssignments_IsCurrent DEFAULT (1),
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_CaseAssignments_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc                  DATETIME2(3)         NULL,
        CONSTRAINT PK_CaseAssignments PRIMARY KEY CLUSTERED (CaseAssignmentId),
        CONSTRAINT FK_CaseAssignments_Cases FOREIGN KEY (CaseId) REFERENCES dbo.Cases(CaseId),
        CONSTRAINT FK_CaseAssignments_Surveyors FOREIGN KEY (SurveyorId) REFERENCES dbo.Surveyors(SurveyorId)
    );
END
GO

IF OBJECT_ID('dbo.SurveyorLatestLocations', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SurveyorLatestLocations
    (
        SurveyorId                    BIGINT               NOT NULL,
        Latitude                      DECIMAL(10,7)        NOT NULL,
        Longitude                     DECIMAL(10,7)        NOT NULL,
        Heading                       DECIMAL(9,4)         NULL,
        SpeedKmh                      DECIMAL(9,4)         NULL,
        AccuracyMeters                DECIMAL(9,4)         NULL,
        LocationTimestampUtc          DATETIME2(3)         NOT NULL,
        SourceChannel                 NVARCHAR(50)         NULL,
        DeviceId                      NVARCHAR(100)        NULL,
        CityId                        INT                  NULL,
        ZoneId                        INT                  NULL,
        SubzoneId                     INT                  NULL,
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_SurveyorLatestLocations_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc                  DATETIME2(3)         NULL,
        CONSTRAINT PK_SurveyorLatestLocations PRIMARY KEY CLUSTERED (SurveyorId),
        CONSTRAINT FK_SurveyorLatestLocations_Surveyors FOREIGN KEY (SurveyorId) REFERENCES dbo.Surveyors(SurveyorId),
        CONSTRAINT FK_SurveyorLatestLocations_Cities FOREIGN KEY (CityId) REFERENCES dbo.Cities(CityId),
        CONSTRAINT FK_SurveyorLatestLocations_Zones FOREIGN KEY (ZoneId) REFERENCES dbo.Zones(ZoneId),
        CONSTRAINT FK_SurveyorLatestLocations_Subzones FOREIGN KEY (SubzoneId) REFERENCES dbo.Subzones(SubzoneId)
    );
END
GO

IF OBJECT_ID('dbo.SurveyorLocationHistory', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SurveyorLocationHistory
    (
        SurveyorLocationHistoryId     BIGINT IDENTITY(1,1) NOT NULL,
        SurveyorId                    BIGINT               NOT NULL,
        Latitude                      DECIMAL(10,7)        NOT NULL,
        Longitude                     DECIMAL(10,7)        NOT NULL,
        Heading                       DECIMAL(9,4)         NULL,
        SpeedKmh                      DECIMAL(9,4)         NULL,
        AccuracyMeters                DECIMAL(9,4)         NULL,
        LocationTimestampUtc          DATETIME2(3)         NOT NULL,
        SourceChannel                 NVARCHAR(50)         NULL,
        DeviceId                      NVARCHAR(100)        NULL,
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_SurveyorLocationHistory_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_SurveyorLocationHistory PRIMARY KEY CLUSTERED (SurveyorLocationHistoryId),
        CONSTRAINT FK_SurveyorLocationHistory_Surveyors FOREIGN KEY (SurveyorId) REFERENCES dbo.Surveyors(SurveyorId)
    );
END
GO

/*==============================================================
  History / Audit / Metrics
==============================================================*/
IF OBJECT_ID('dbo.CaseStatusHistory', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.CaseStatusHistory
    (
        CaseStatusHistoryId           BIGINT IDENTITY(1,1) NOT NULL,
        CaseId                        BIGINT               NOT NULL,
        PreviousStatusCode            NVARCHAR(50)         NULL,
        NewStatusCode                 NVARCHAR(50)         NOT NULL,
        ChangedAtUtc                  DATETIME2(3)         NOT NULL,
        ChangeSource                  NVARCHAR(100)        NULL,
        CorrelationId                 UNIQUEIDENTIFIER     NULL,
        Notes                         NVARCHAR(1000)       NULL,
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_CaseStatusHistory_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_CaseStatusHistory PRIMARY KEY CLUSTERED (CaseStatusHistoryId),
        CONSTRAINT FK_CaseStatusHistory_Cases FOREIGN KEY (CaseId) REFERENCES dbo.Cases(CaseId)
    );
END
GO

IF OBJECT_ID('dbo.SurveyorStatusHistory', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SurveyorStatusHistory
    (
        SurveyorStatusHistoryId       BIGINT IDENTITY(1,1) NOT NULL,
        SurveyorId                    BIGINT               NOT NULL,
        PreviousStatusCode            NVARCHAR(50)         NULL,
        NewStatusCode                 NVARCHAR(50)         NOT NULL,
        ChangedAtUtc                  DATETIME2(3)         NOT NULL,
        ChangeSource                  NVARCHAR(100)        NULL,
        CorrelationId                 UNIQUEIDENTIFIER     NULL,
        Notes                         NVARCHAR(1000)       NULL,
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_SurveyorStatusHistory_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_SurveyorStatusHistory PRIMARY KEY CLUSTERED (SurveyorStatusHistoryId),
        CONSTRAINT FK_SurveyorStatusHistory_Surveyors FOREIGN KEY (SurveyorId) REFERENCES dbo.Surveyors(SurveyorId)
    );
END
GO

IF OBJECT_ID('dbo.DashboardMetrics', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.DashboardMetrics
    (
        DashboardMetricsId            BIGINT IDENTITY(1,1) NOT NULL,
        MetricsKey                    NVARCHAR(100)        NOT NULL,
        TotalSurveyors                INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_TotalSurveyors DEFAULT (0),
        ActiveSurveyors               INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_ActiveSurveyors DEFAULT (0),
        InactiveSurveyors             INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_InactiveSurveyors DEFAULT (0),
        OnBreakSurveyors              INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_OnBreakSurveyors DEFAULT (0),
        TotalCases                    INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_TotalCases DEFAULT (0),
        OpenCases                     INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_OpenCases DEFAULT (0),
        ClosedCases                   INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_ClosedCases DEFAULT (0),
        AvgResponseTimeSeconds        INT                  NOT NULL CONSTRAINT DF_DashboardMetrics_AvgResponseTimeSeconds DEFAULT (0),
        CalculatedAtUtc               DATETIME2(3)         NOT NULL,
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_DashboardMetrics_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc                  DATETIME2(3)         NULL,
        CONSTRAINT PK_DashboardMetrics PRIMARY KEY CLUSTERED (DashboardMetricsId),
        CONSTRAINT UQ_DashboardMetrics_MetricsKey UNIQUE (MetricsKey)
    );
END
GO

IF OBJECT_ID('dbo.AuditTrail', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditTrail
    (
        AuditTrailId                  BIGINT IDENTITY(1,1) NOT NULL,
        EventId                       UNIQUEIDENTIFIER     NULL,
        CorrelationId                 UNIQUEIDENTIFIER     NULL,
        CausationId                   UNIQUEIDENTIFIER     NULL,
        AuditTypeCode                 NVARCHAR(100)        NOT NULL,
        EntityTypeCode                NVARCHAR(100)        NOT NULL,
        EntityId                      NVARCHAR(100)        NOT NULL,
        ActionCode                    NVARCHAR(100)        NOT NULL,
        PerformedBy                   NVARCHAR(200)        NULL,
        SourceSystem                  NVARCHAR(100)        NULL,
        PayloadJson                   NVARCHAR(MAX)        NULL,
        EventOccurredAtUtc            DATETIME2(3)         NULL,
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_AuditTrail_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_AuditTrail PRIMARY KEY CLUSTERED (AuditTrailId)
    );
END
GO

/*==============================================================
  Optional simulation support
==============================================================*/
IF OBJECT_ID('dbo.SimulationRuns', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.SimulationRuns
    (
        SimulationRunId               BIGINT IDENTITY(1,1) NOT NULL,
        RunName                       NVARCHAR(200)        NOT NULL,
        RegionCode                    NVARCHAR(20)         NOT NULL CONSTRAINT DF_SimulationRuns_RegionCode DEFAULT ('JO'),
        JourneyCount                  INT                  NOT NULL CONSTRAINT DF_SimulationRuns_JourneyCount DEFAULT (0),
        SurveyorCount                 INT                  NOT NULL CONSTRAINT DF_SimulationRuns_SurveyorCount DEFAULT (0),
        CaseCount                     INT                  NOT NULL CONSTRAINT DF_SimulationRuns_CaseCount DEFAULT (0),
        StatusCode                    NVARCHAR(50)         NOT NULL CONSTRAINT DF_SimulationRuns_StatusCode DEFAULT ('Created'),
        StartedAtUtc                  DATETIME2(3)         NULL,
        EndedAtUtc                    DATETIME2(3)         NULL,
        Notes                         NVARCHAR(1000)       NULL,
        CreatedAtUtc                  DATETIME2(3)         NOT NULL CONSTRAINT DF_SimulationRuns_CreatedAtUtc DEFAULT (SYSUTCDATETIME()),
        UpdatedAtUtc                  DATETIME2(3)         NULL,
        CONSTRAINT PK_SimulationRuns PRIMARY KEY CLUSTERED (SimulationRunId)
    );
END
GO

/*==============================================================
  Indexes
==============================================================*/
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Zones_CityId' AND object_id = OBJECT_ID('dbo.Zones'))
    CREATE NONCLUSTERED INDEX IX_Zones_CityId ON dbo.Zones(CityId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Subzones_ZoneId' AND object_id = OBJECT_ID('dbo.Subzones'))
    CREATE NONCLUSTERED INDEX IX_Subzones_ZoneId ON dbo.Subzones(ZoneId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Surveyors_StatusCode' AND object_id = OBJECT_ID('dbo.Surveyors'))
    CREATE NONCLUSTERED INDEX IX_Surveyors_StatusCode ON dbo.Surveyors(StatusCode);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Surveyors_Location' AND object_id = OBJECT_ID('dbo.Surveyors'))
    CREATE NONCLUSTERED INDEX IX_Surveyors_Location ON dbo.Surveyors(CityId, ZoneId, SubzoneId, StatusCode);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Cases_StatusCode' AND object_id = OBJECT_ID('dbo.Cases'))
    CREATE NONCLUSTERED INDEX IX_Cases_StatusCode ON dbo.Cases(StatusCode);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Cases_AssignedSurveyorId' AND object_id = OBJECT_ID('dbo.Cases'))
    CREATE NONCLUSTERED INDEX IX_Cases_AssignedSurveyorId ON dbo.Cases(AssignedSurveyorId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Cases_Location' AND object_id = OBJECT_ID('dbo.Cases'))
    CREATE NONCLUSTERED INDEX IX_Cases_Location ON dbo.Cases(CityId, ZoneId, SubzoneId, StatusCode);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Cases_RegisteredAtUtc' AND object_id = OBJECT_ID('dbo.Cases'))
    CREATE NONCLUSTERED INDEX IX_Cases_RegisteredAtUtc ON dbo.Cases(RegisteredAtUtc DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_CaseAssignments_CaseId_IsCurrent' AND object_id = OBJECT_ID('dbo.CaseAssignments'))
    CREATE NONCLUSTERED INDEX IX_CaseAssignments_CaseId_IsCurrent ON dbo.CaseAssignments(CaseId, IsCurrent);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_CaseAssignments_SurveyorId_IsCurrent' AND object_id = OBJECT_ID('dbo.CaseAssignments'))
    CREATE NONCLUSTERED INDEX IX_CaseAssignments_SurveyorId_IsCurrent ON dbo.CaseAssignments(SurveyorId, IsCurrent);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_SurveyorLocationHistory_SurveyorId_Timestamp' AND object_id = OBJECT_ID('dbo.SurveyorLocationHistory'))
    CREATE NONCLUSTERED INDEX IX_SurveyorLocationHistory_SurveyorId_Timestamp ON dbo.SurveyorLocationHistory(SurveyorId, LocationTimestampUtc DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_CaseStatusHistory_CaseId_ChangedAtUtc' AND object_id = OBJECT_ID('dbo.CaseStatusHistory'))
    CREATE NONCLUSTERED INDEX IX_CaseStatusHistory_CaseId_ChangedAtUtc ON dbo.CaseStatusHistory(CaseId, ChangedAtUtc DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_SurveyorStatusHistory_SurveyorId_ChangedAtUtc' AND object_id = OBJECT_ID('dbo.SurveyorStatusHistory'))
    CREATE NONCLUSTERED INDEX IX_SurveyorStatusHistory_SurveyorId_ChangedAtUtc ON dbo.SurveyorStatusHistory(SurveyorId, ChangedAtUtc DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AuditTrail_Entity' AND object_id = OBJECT_ID('dbo.AuditTrail'))
    CREATE NONCLUSTERED INDEX IX_AuditTrail_Entity ON dbo.AuditTrail(EntityTypeCode, EntityId, CreatedAtUtc DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AuditTrail_CorrelationId' AND object_id = OBJECT_ID('dbo.AuditTrail'))
    CREATE NONCLUSTERED INDEX IX_AuditTrail_CorrelationId ON dbo.AuditTrail(CorrelationId);
GO

/*==============================================================
  Seed minimal data for dashboard metrics row
==============================================================*/
IF NOT EXISTS (SELECT 1 FROM dbo.DashboardMetrics WHERE MetricsKey = 'default')
BEGIN
    INSERT INTO dbo.DashboardMetrics
    (
        MetricsKey,
        TotalSurveyors,
        ActiveSurveyors,
        InactiveSurveyors,
        OnBreakSurveyors,
        TotalCases,
        OpenCases,
        ClosedCases,
        AvgResponseTimeSeconds,
        CalculatedAtUtc
    )
    VALUES
    (
        'default',
        0,0,0,0,0,0,0,0,
        SYSUTCDATETIME()
    );
END
GO

PRINT 'Najm GeoLocator POC schema created successfully.';
GO
