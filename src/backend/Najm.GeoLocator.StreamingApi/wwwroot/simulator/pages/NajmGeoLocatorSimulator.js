const enums = {
    SurveyorStatus: { Active: 1, Offline: 2, OnBreak: 3 },
    CaseStatus: {
        Registered: 1,
        Assigned: 2,
        Arrived: 3,
        Closed: 4,
        Rejected: 5,
        Duplicate: 6,
    },
    CaseType: { Normal: 1, RMS: 2 },
    VehicleType: { Car: 1, Motorcycle: 2 },
};
const defaultConfig = {
    apiBaseUrl: "https://localhost:53482",
    signalRUrl: "https://localhost:53482/hubs/surveyor-location",
    googleMapsKey: "AIzaSyA-JDQJfmKAMXRVNotfWb4Nc2Iw1jhC98A",
    signalRSendMethod: "PublishSurveyorLocation",
    locationFallbackPath: "/api/streaming/location-fallback",
    geoPreset: "JO",
    centerLat: 31.953808,
    centerLng: 35.831322,
    radiusKm: 3,
    cityId: 3,
    zoneId: 7,
    subzoneId: 10,
    surveyorCount: 10,
    surveyorActive: 6,
    surveyorOffline: 2,
    surveyorBreak: 2,
    motorcyclePct: 20,
    maxCasesPerSurveyor: 3,
    locationIntervalSec: 10,
    movementSpeedMultiplier: 1,
    accuracyMeters: 10,
    caseCount: 10,
    caseUnassigned: 3,
    caseCreationDelayMs: 300,
    assignmentDelayMs: 1200,
    closeDelayMs: 10000,
    caseTypeMix: "mixed",
    concurrentJourneyLimit: 200,
    randomJitterPct: 12,
    reconnectAttempts: 3,
    forceRestFallbackPct: 0,
    verboseLogging: true,
    autoLoopIdle: true,
    simulatorSeed: 1,
    deviceName: "Device-01",
    idScope: "T01",
    surveyorStartNumber: 1,
    caseStartNumber: 1,
    useSeededRandom: true,
};
const app = {
    map: null,
    googleLoaded: false,
    mapLoadingPromise: null,
    directionsService: null,
    surveyors: [],
    cases: [],
    timers: new Map(),
    surveyorMarkers: new Map(),
    caseMarkers: new Map(),
    paths: new Map(),
    paused: false,
    stopped: false,
    metricsTimer: null,
    eventsSent: 0,
    runId: null,
    idCounters: { surveyor: 1, case: 1, journey: 1 },
    config: {},
    rngState: 1,
    errorCount: 0,
    logs: [],
    monitorTimer: null,
    lastMonitorTick: performance.now(),
    controlConnection: null,
    controlHubUrl: null,
    controlCommandQueue: Promise.resolve(),
    signalRStreamingEnabled: true,
    signalRToggleBusy: false,
};
const nowIso = () => new Date().toISOString();
function normalizeSeed(seed){
    const n = Number(seed);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}
function resetRng(){
    app.rngState = normalizeSeed(app.config.simulatorSeed || 1) >>> 0;
    if (app.rngState === 0) app.rngState = 1;
}
function seededRandom(){
    // Deterministic LCG to let multiple devices generate predictable, non-overlapping test data.
    app.rngState = (1664525 * app.rngState + 1013904223) >>> 0;
    return app.rngState / 4294967296;
}
const random01 = () => app.config?.useSeededRandom ? seededRandom() : Math.random();
const rand = (a, b) => random01() * (b - a) + a;
const chance = (p) => random01() * 100 < p;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const loadConfig = () => {
    try {
        return {
            ...defaultConfig,
            ...JSON.parse(localStorage.getItem("najm-sim-config") || "{}"),
        };
    } catch {
        return { ...defaultConfig };
    }
};
const saveConfig = () =>
    localStorage.setItem("najm-sim-config", JSON.stringify(app.config));
const setValue = (id, v) => (document.getElementById(id).value = v);
const getNum = (id) => Number(document.getElementById(id).value),
    getStr = (id) => document.getElementById(id).value,
    getBool = (id) => document.getElementById(id).value === "true";
function fillConfig(c) {
    [
        "ApiBaseUrl",
        "SignalRUrl",
        "GoogleMapsKey",
        "SignalRSendMethod",
        "LocationFallbackPath",
        "GeoPreset",
        "CenterLat",
        "CenterLng",
        "RadiusKm",
        "CityId",
        "ZoneId",
        "SubzoneId",
        "SurveyorCount",
        "SurveyorActive",
        "SurveyorOffline",
        "SurveyorBreak",
        "MotorcyclePct",
        "MaxCasesPerSurveyor",
        "LocationIntervalSec",
        "MovementSpeedMultiplier",
        "AccuracyMeters",
        "CaseCount",
        "CaseUnassigned",
        "CaseCreationDelayMs",
        "AssignmentDelayMs",
        "CloseDelayMs",
        "CaseTypeMix",
        "ConcurrentJourneyLimit",
        "RandomJitterPct",
        "ReconnectAttempts",
        "ForceRestFallbackPct",
        "VerboseLogging",
        "AutoLoopIdle",
        "SimulatorSeed",
        "DeviceName",
        "IdScope",
        "SurveyorStartNumber",
        "CaseStartNumber",
        "UseSeededRandom",
    ].forEach((k) =>
        setValue("cfg" + k, c[k.charAt(0).toLowerCase() + k.slice(1)]),
    );
}
function collectConfig() {
    app.config = {
        apiBaseUrl: getStr("cfgApiBaseUrl").replace(/\/$/, ""),
        signalRUrl: getStr("cfgSignalRUrl"),
        googleMapsKey: getStr("cfgGoogleMapsKey"),
        signalRSendMethod: getStr("cfgSignalRSendMethod"),
        locationFallbackPath: getStr("cfgLocationFallbackPath"),
        geoPreset: getStr("cfgGeoPreset"),
        centerLat: getNum("cfgCenterLat"),
        centerLng: getNum("cfgCenterLng"),
        radiusKm: getNum("cfgRadiusKm"),
        cityId: getNum("cfgCityId"),
        zoneId: getNum("cfgZoneId"),
        subzoneId: getNum("cfgSubzoneId"),
        surveyorCount: getNum("cfgSurveyorCount"),
        surveyorActive: getNum("cfgSurveyorActive"),
        surveyorOffline: getNum("cfgSurveyorOffline"),
        surveyorBreak: getNum("cfgSurveyorBreak"),
        motorcyclePct: getNum("cfgMotorcyclePct"),
        maxCasesPerSurveyor: getNum("cfgMaxCasesPerSurveyor"),
        locationIntervalSec: getNum("cfgLocationIntervalSec"),
        movementSpeedMultiplier: getNum("cfgMovementSpeedMultiplier"),
        accuracyMeters: getNum("cfgAccuracyMeters"),
        caseCount: getNum("cfgCaseCount"),
        caseUnassigned: getNum("cfgCaseUnassigned"),
        caseCreationDelayMs: getNum("cfgCaseCreationDelayMs"),
        assignmentDelayMs: getNum("cfgAssignmentDelayMs"),
        closeDelayMs: getNum("cfgCloseDelayMs"),
        caseTypeMix: getStr("cfgCaseTypeMix"),
        concurrentJourneyLimit: getNum("cfgConcurrentJourneyLimit"),
        randomJitterPct: getNum("cfgRandomJitterPct"),
        reconnectAttempts: getNum("cfgReconnectAttempts"),
        forceRestFallbackPct: getNum("cfgForceRestFallbackPct"),
        verboseLogging: getBool("cfgVerboseLogging"),
        autoLoopIdle: getBool("cfgAutoLoopIdle"),
        simulatorSeed: getNum("cfgSimulatorSeed"),
        deviceName: getStr("cfgDeviceName") || "Device-01",
        idScope: getStr("cfgIdScope") || "T01",
        surveyorStartNumber: getNum("cfgSurveyorStartNumber") || 1,
        caseStartNumber: getNum("cfgCaseStartNumber") || 1,
        useSeededRandom: getBool("cfgUseSeededRandom"),
    };
    resetRng();
    if (app.surveyors.length === 0 && app.cases.length === 0) {
        app.idCounters.surveyor = app.config.surveyorStartNumber;
        app.idCounters.case = app.config.caseStartNumber;
    }
    saveConfig();
    return app.config;
}
function applyPreset(p) {
    if (p === "SA") {
        Object.assign(app.config, {
            centerLat: 24.7136,
            centerLng: 46.6753,
            radiusKm: 25,
            cityId: 3,
            zoneId: 6,
            subzoneId: 1,
        });
    } else if (p === "JO") {
        Object.assign(app.config, {
            centerLat: 31.953808,
            centerLng: 35.831322,
            radiusKm: 3,
            cityId: 3,
            zoneId: 7,
            subzoneId: 10,
        });
    }
    fillConfig(app.config);
    saveConfig();
}
function log(message, level = "info", data = null) {
    const box = document.getElementById("logBox");
    const safeLevel = ["info", "warn", "error", "success"].includes(level) ? level : "info";
    if (safeLevel === "error") app.errorCount++;
    const entry = { at: new Date().toISOString(), level: safeLevel, message, data };
    app.logs.unshift(entry);
    app.logs = app.logs.slice(0, 1000);
    if (!box) return;
    const line = document.createElement("div");
    line.className = `log-line ${safeLevel}`;
    line.innerHTML = `<div class="log-meta"><span class="log-level-${safeLevel}">[${safeLevel.toUpperCase()}]</span> ${new Date().toLocaleTimeString()}</div><div>${escapeHtml(message)}</div>${data ? `<pre class="mono" style="white-space:pre-wrap;color:#9fb0cf;margin:6px 0 0">${escapeHtml(JSON.stringify(data, null, 2))}</pre>` : ""}`;
    box.prepend(line);
    while (box.children.length > 250) box.removeChild(box.lastChild);
    renderStats();
}
const escapeHtml = (s) =>
    String(s).replace(
        /[&<>"']/g,
        (m) =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
            m
            ],
    );
function randomPointInRadius(lat, lng, radiusKm) {
    const r = radiusKm / 111.32,
        u = random01(),
        v = random01(),
        w = r * Math.sqrt(u),
        t = 2 * Math.PI * v,
        x = w * Math.cos(t),
        y = w * Math.sin(t);
    return { lat: lat + y, lng: lng + x / Math.cos((lat * Math.PI) / 180) };
}
function generateId(prefix, counter) {
    const d = new Date();
    const ds = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
    const scope = (app.config.idScope || `S${app.config.simulatorSeed || 1}`).replace(/[^A-Za-z0-9_-]/g, "");
    return `${prefix}-${scope}-${ds}-${String(counter).padStart(6, "0")}`;
}
function buildEventEnvelope(eventType, entityType, entityId, payload) {
    return {
        eventId: crypto.randomUUID(),
        eventType,
        eventVersion: "1.0",
        occurredAtUtc: nowIso(),
        publishedAtUtc: nowIso(),
        source: {
            system: "Najm.GeoLocator.Simulator",
            channel: "HTML",
            clientType: "SimulatorUI",
            deviceName: app.config.deviceName || "Device-01",
            simulatorSeed: app.config.simulatorSeed || 1,
        },
        correlationId: app.runId || crypto.randomUUID(),
        causationId: null,
        partitionKey: `${entityType.toLowerCase()}-${entityId}`,
        entityType,
        entityId,
        payload,
    };
}
async function postJson(path, body) {
    const res = await fetch(`${app.config.apiBaseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    app.eventsSent++;
    renderStats();
    return res;
}
function renderSignalRToggle() {
    const btn = document.getElementById("btnToggleSignalR");
    if (!btn) return;
    btn.disabled = app.signalRToggleBusy;
    btn.textContent = app.signalRStreamingEnabled ? "Disconnect SignalR" : "Connect SignalR";
    btn.classList.toggle("connected", app.signalRStreamingEnabled);
    btn.classList.toggle("disconnected", !app.signalRStreamingEnabled);
    btn.setAttribute("aria-pressed", String(app.signalRStreamingEnabled));
}
async function disconnectSurveyorSignalR(s) {
    try {
        await s.connection?.stop();
    } catch { }
    s.connection = null;
    s.signalRState = "Disconnected";
}
async function connectSignalRStreaming() {
    app.signalRStreamingEnabled = true;
    renderSignalRToggle();
    if (app.surveyors.length === 0) {
        log("SignalR streaming enabled", "success");
        return;
    }
    const results = await Promise.allSettled(
        app.surveyors.map((s) => ensureSignalRConnection(s)),
    );
    const failed = results.filter((r) => r.status === "rejected").length;
    log(
        failed
            ? `SignalR streaming enabled with ${failed} failed connection(s)`
            : "SignalR streaming connected for surveyors",
        failed ? "warn" : "success",
    );
    renderSurveyors();
    renderStats();
}
async function disconnectSignalRStreaming() {
    app.signalRStreamingEnabled = false;
    renderSignalRToggle();
    await Promise.all(app.surveyors.map((s) => disconnectSurveyorSignalR(s)));
    log("SignalR streaming disconnected. Location ticks will use REST fallback.", "warn");
    renderSurveyors();
    renderStats();
}
async function toggleSignalRStreaming() {
    if (app.signalRToggleBusy) return;
    app.signalRToggleBusy = true;
    renderSignalRToggle();
    try {
        if (app.signalRStreamingEnabled) await disconnectSignalRStreaming();
        else await connectSignalRStreaming();
    } finally {
        app.signalRToggleBusy = false;
        renderSignalRToggle();
    }
}
async function ensureSignalRConnection(s) {
    if (!app.signalRStreamingEnabled)
        throw new Error("SignalR streaming is disconnected by simulator toggle");
    if (!window.signalR) throw new Error("SignalR lib missing");
    if (
        s.connection &&
        s.signalRState === "Connected" &&
        s.connection.state === signalR.HubConnectionState.Connected
    )
        return s.connection;
    let attempts = 0,
        lastErr = null;
    while (attempts <= app.config.reconnectAttempts) {
        try {
            s.signalRState = "Connecting";
            renderSurveyors();
            renderStats();
            const conn = new signalR.HubConnectionBuilder()
                .withUrl(app.config.signalRUrl)
                .withAutomaticReconnect()
                .build();
            conn.onreconnecting(() => {
                s.signalRState = "Connecting";
                renderSurveyors();
                renderStats();
            });
            conn.onreconnected(() => {
                s.signalRState = "Connected";
                renderSurveyors();
                renderStats();
            });
            conn.onclose(() => {
                s.signalRState = "Disconnected";
                s.connection = null;
                renderSurveyors();
                renderStats();
            });
            await conn.start();
            s.connection = conn;
            s.signalRState = "Connected";
            renderSurveyors();
            renderStats();
            return conn;
        } catch (err) {
            lastErr = err;
            attempts++;
            await sleep(600 * attempts);
        }
    }
    s.signalRState = "Disconnected";
    renderSurveyors();
    renderStats();
    throw lastErr || new Error("SignalR connection failed");
}
async function sendLocationPayload(s, payload) {
    const env = buildEventEnvelope(
        "SurveyorLocationUpdated",
        "Surveyor",
        s.id,
        payload,
    );
    if (app.signalRStreamingEnabled && !chance(app.config.forceRestFallbackPct)) {
        try {
            const conn = await ensureSignalRConnection(s);
            await conn.invoke(app.config.signalRSendMethod, env);
            app.eventsSent++;
            s.lastSignalRMessageAt = new Date();
            renderStats();
            return;
        } catch (err) {
            log(`SignalR failed for ${s.name}, using REST fallback`, "warn", {
                error: String(err),
            });
        }
    }
    await postJson(app.config.locationFallbackPath, env);
    s.signalRState = app.signalRStreamingEnabled ? "FallbackREST" : "Disconnected";
    renderSurveyors();
}
function readField(obj, ...names) {
    if (!obj || typeof obj !== "object") return undefined;
    for (const name of names) {
        if (Object.prototype.hasOwnProperty.call(obj, name)) return obj[name];
    }
    const wanted = names.map((x) => String(x).toLowerCase());
    const key = Object.keys(obj).find((x) => wanted.includes(x.toLowerCase()));
    return key ? obj[key] : undefined;
}
function commandPayload(command) {
    const payload = readField(command, "payload", "Payload");
    return payload && typeof payload === "object" ? payload : null;
}
function commandValue(command, ...names) {
    const direct = readField(command, ...names);
    if (direct !== undefined) return direct;
    return readField(commandPayload(command), ...names);
}
function numberOr(value, fallback) {
    if (value === undefined || value === null || value === "") return fallback;
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}
function textOr(value, fallback = null) {
    return value === undefined || value === null || value === ""
        ? fallback
        : String(value);
}
function commandAction(command) {
    return String(commandValue(command, "action") || commandValue(command, "eventType") || "")
        .trim()
        .toLowerCase()
        .replace(/[\s_-]/g, "");
}
function commandCount(command) {
    return Math.max(1, Math.min(100, numberOr(commandValue(command, "count"), 1)));
}
function applySurveyorOverrides(s, input) {
    const name = textOr(commandValue(input, "name", "surveyorName"), null),
        vehicleType = numberOr(commandValue(input, "vehicleType"), s.vehicleType),
        status = numberOr(
            commandValue(input, "surveyorStatus", "status", "newStatus"),
            s.status,
        ),
        lat = numberOr(commandValue(input, "latitude", "lat"), s.lat),
        lng = numberOr(commandValue(input, "longitude", "lng"), s.lng),
        cityId = numberOr(commandValue(input, "cityId"), s.cityId),
        zoneId = numberOr(commandValue(input, "zoneId"), s.zoneId),
        subzoneId = numberOr(commandValue(input, "subzoneId"), s.subzoneId);
    if (name) s.name = name;
    s.vehicleType = vehicleType;
    s.status = status;
    s.lat = lat;
    s.lng = lng;
    s.cityId = cityId;
    s.zoneId = zoneId;
    s.subzoneId = subzoneId;
}
function applyCaseOverrides(c, input) {
    const caseNumber = textOr(commandValue(input, "caseNumber", "number"), null),
        caseType = numberOr(commandValue(input, "caseType"), c.caseType),
        status = numberOr(commandValue(input, "caseStatus", "status", "newStatus"), c.status),
        lat = numberOr(commandValue(input, "latitude", "lat"), c.lat),
        lng = numberOr(commandValue(input, "longitude", "lng"), c.lng),
        cityId = numberOr(commandValue(input, "cityId"), c.cityId),
        zoneId = numberOr(commandValue(input, "zoneId"), c.zoneId),
        subzoneId = numberOr(commandValue(input, "subzoneId"), c.subzoneId),
        priority = textOr(commandValue(input, "priority"), c.priority),
        assignedSurveyorId = textOr(
            commandValue(input, "assignedSurveyorId", "surveyorId", "newSurveyorId"),
            c.assignedSurveyorId,
        ),
        createdTimeUtc = textOr(commandValue(input, "createdTimeUtc"), c.createdTimeUtc),
        assignmentTimeUtc = textOr(commandValue(input, "assignmentTimeUtc"), c.assignmentTimeUtc),
        arrivalTimeUtc = textOr(commandValue(input, "arrivalTimeUtc"), c.arrivalTimeUtc),
        closedTimeUtc = textOr(commandValue(input, "closedTimeUtc"), c.closedTimeUtc);
    if (caseNumber) c.caseNumber = caseNumber;
    c.caseType = caseType;
    c.status = status;
    c.lat = lat;
    c.lng = lng;
    c.cityId = cityId;
    c.zoneId = zoneId;
    c.subzoneId = subzoneId;
    c.priority = priority;
    c.assignedSurveyorId = assignedSurveyorId;
    c.createdTimeUtc = createdTimeUtc;
    c.assignmentTimeUtc = assignmentTimeUtc;
    c.arrivalTimeUtc = arrivalTimeUtc;
    c.closedTimeUtc = closedTimeUtc;
}
function findCaseFromCommand(command) {
    const id = textOr(commandValue(command, "caseId", "entityId", "id"), null),
        caseNumber = textOr(commandValue(command, "caseNumber"), null);
    return app.cases.find((x) => x.id === id || x.caseNumber === id || x.caseNumber === caseNumber) || null;
}
function findSurveyorFromCommand(command) {
    const id = textOr(
            commandValue(command, "surveyorId", "newSurveyorId", "assignedSurveyorId", "entityId", "id"),
            null,
        ),
        name = textOr(commandValue(command, "surveyorName", "assignedSurveyorName", "name"), null);
    return app.surveyors.find((x) => x.id === id || x.name === id || x.name === name) || null;
}
function simulatorControlUrl() {
    return `${app.config.apiBaseUrl}/hubs/simulator-control`;
}
async function connectSimulatorControl(force = false) {
    if (!window.signalR) {
        log("Simulator control hub skipped because SignalR client is missing.", "warn");
        return;
    }
    const url = simulatorControlUrl();
    if (
        !force &&
        app.controlConnection &&
        app.controlHubUrl === url &&
        app.controlConnection.state === signalR.HubConnectionState.Connected
    ) {
        return;
    }
    if (app.controlConnection) {
        try {
            await app.controlConnection.stop();
        } catch { }
        app.controlConnection = null;
    }
    const conn = new signalR.HubConnectionBuilder()
        .withUrl(url)
        .withAutomaticReconnect()
        .build();
    conn.on("SimulatorCommand", (command) => {
        app.controlCommandQueue = app.controlCommandQueue
            .then(() => executeSimulatorCommand(command))
            .catch((err) =>
                log("Simulator command queue recovered", "error", { error: String(err) }),
            );
    });
    conn.onreconnecting(() => log("Simulator control channel reconnecting", "warn"));
    conn.onreconnected(() => log("Simulator control channel reconnected", "success"));
    conn.onclose(() => log("Simulator control channel disconnected", "warn"));
    try {
        await conn.start();
        app.controlConnection = conn;
        app.controlHubUrl = url;
        log("Simulator control channel connected", "success", { url });
    } catch (err) {
        log("Simulator control channel failed to connect", "warn", {
            url,
            error: String(err),
        });
    }
}
async function executeSimulatorCommand(command) {
    const action = commandAction(command),
        commandId = textOr(commandValue(command, "commandId"), "-");
    try {
        switch (action) {
            case "start":
            case "startsimulation":
                await startSimulation();
                break;
            case "pause":
            case "pausesimulation":
                pauseSimulation();
                break;
            case "resume":
            case "resumesimulation":
                resumeSimulation();
                break;
            case "stop":
            case "stopsimulation":
                await stopSimulation();
                break;
            case "reset":
            case "resetstate":
                await resetState();
                break;
            case "createsurveyor":
            case "surveyorcreated":
            case "surveyorupdated":
                for (let i = 0; i < commandCount(command); i++)
                    createSurveyor(
                        numberOr(
                            commandValue(command, "surveyorStatus", "status", "newStatus"),
                            enums.SurveyorStatus.Active,
                        ),
                        command,
                    );
                break;
            case "createcase":
            case "casecreated":
            case "caseupdated":
                for (let i = 0; i < commandCount(command); i++)
                    createCase(
                        numberOr(
                            commandValue(command, "caseStatus", "status", "newStatus"),
                            enums.CaseStatus.Registered,
                        ),
                        command,
                    );
                break;
            case "createandassigncase": {
                const c = createCase(
                    numberOr(commandValue(command, "caseStatus", "status"), enums.CaseStatus.Registered),
                    command,
                );
                const s = findSurveyorFromCommand(command) || findAssignableSurveyor();
                if (!s) throw new Error("No matching or assignable surveyor found.");
                await assignCaseToSurveyor(c, s);
                break;
            }
            case "caseassigned":
            case "casereassigned":
            case "assigncase":
            case "reassigncase": {
                const c = findCaseFromCommand(command),
                    s = findSurveyorFromCommand(command) || findAssignableSurveyor();
                if (!c) throw new Error("Case was not found in simulator state.");
                if (!s) throw new Error("Surveyor was not found in simulator state.");
                await assignCaseToSurveyor(c, s);
                break;
            }
            case "changecasestatus":
            case "casechangestatus":
            case "casestatuschanged":
                await changeCaseStatusFromCommand(command);
                break;
            case "changesurveyorstatus":
            case "surveyorchangestatus":
            case "surveyorstatuschanged":
                await changeSurveyorStatusFromCommand(command);
                break;
            case "changestatus":
                if (findCaseFromCommand(command)) await changeCaseStatusFromCommand(command);
                else await changeSurveyorStatusFromCommand(command);
                break;
            case "arrivecase":
            case "triggerarrival":
            case "surveyorarrivedatcase":
                await markCaseArrivedFromCommand(command);
                break;
            case "closecase": {
                const c = findCaseFromCommand(command);
                if (!c) throw new Error("Case was not found in simulator state.");
                await changeCaseStatus(c, enums.CaseStatus.Closed);
                break;
            }
            default:
                throw new Error(`Unsupported simulator action '${action || "empty"}'.`);
        }
        log(`Simulator command executed: ${action}`, "success", { commandId });
    } catch (err) {
        log(`Simulator command failed: ${action || "unknown"}`, "error", {
            commandId,
            error: String(err),
        });
    }
}
async function changeCaseStatusFromCommand(command) {
    const c = findCaseFromCommand(command),
        next = numberOr(commandValue(command, "caseStatus", "status", "newStatus"), null);
    if (!c) throw new Error("Case was not found in simulator state.");
    if (!next) throw new Error("Case status is required.");
    await changeCaseStatus(c, next);
}
async function changeSurveyorStatusFromCommand(command) {
    const s = findSurveyorFromCommand(command),
        next = numberOr(commandValue(command, "surveyorStatus", "status", "newStatus"), null);
    if (!s) throw new Error("Surveyor was not found in simulator state.");
    if (!next) throw new Error("Surveyor status is required.");
    await emitSurveyorStatusEvent(
        s,
        s.status,
        next,
        textOr(commandValue(command, "reasonCode"), "REMOTE_CONTROL"),
        textOr(commandValue(command, "reasonText"), "GeoLocator simulator control command"),
    );
}
async function markCaseArrivedFromCommand(command) {
    const c = findCaseFromCommand(command),
        s =
            findSurveyorFromCommand(command) ||
            app.surveyors.find((x) => x.id === c?.assignedSurveyorId);
    if (!c) throw new Error("Case was not found in simulator state.");
    if (!s) throw new Error("Surveyor was not found in simulator state.");
    await markCaseArrived(c, s);
}
function createSurveyor(status = enums.SurveyorStatus.Active, overrides = null) {
    const requestedId = textOr(commandValue(overrides, "surveyorId", "entityId", "id"), null);
    if (requestedId) {
        const existing = app.surveyors.find((x) => x.id === requestedId);
        if (existing) {
            applySurveyorOverrides(existing, overrides);
            upsertSurveyorMarker(existing);
            renderSurveyors();
            renderManualSelectors();
            renderStats();
            return existing;
        }
    }
    const id = requestedId || generateId("SVY", app.idCounters.surveyor++),
        loc = randomPointInRadius(
            app.config.centerLat,
            app.config.centerLng,
            app.config.radiusKm,
        );
    const s = {
        id,
        name: textOr(commandValue(overrides, "name", "surveyorName"), `Surveyor ${id.split("-").at(-1)}`),
        status: numberOr(commandValue(overrides, "surveyorStatus", "status", "newStatus"), status),
        vehicleType: numberOr(commandValue(overrides, "vehicleType"), chance(app.config.motorcyclePct)
            ? enums.VehicleType.Motorcycle
            : enums.VehicleType.Car),
        lat: numberOr(commandValue(overrides, "latitude", "lat"), loc.lat),
        lng: numberOr(commandValue(overrides, "longitude", "lng"), loc.lng),
        assignedCaseIds: [],
        currentCaseId: null,
        signalRState: "Disconnected",
        connection: null,
        routePath: [],
        routeIndex: 0,
        journeyId: null,
        paused: false,
        cityId: numberOr(commandValue(overrides, "cityId"), app.config.cityId),
        zoneId: numberOr(commandValue(overrides, "zoneId"), app.config.zoneId),
        subzoneId: numberOr(commandValue(overrides, "subzoneId"), app.config.subzoneId),
    };
    app.surveyors.push(s);
    upsertSurveyorMarker(s);
    renderSurveyors();
    renderManualSelectors();
    renderStats();
    emitSurveyorStatusEvent(
        s,
        null,
        s.status,
        "SIM_CREATED",
        "Surveyor generated by simulator",
    ).catch((err) =>
        log("Failed to publish surveyor event", "error", { error: String(err) }),
    );
    return s;
}
function createCase(status = enums.CaseStatus.Registered, overrides = null) {
    const requestedId = textOr(commandValue(overrides, "caseId", "entityId", "id"), null);
    if (requestedId) {
        const existing = app.cases.find((x) => x.id === requestedId);
        if (existing) {
            applyCaseOverrides(existing, overrides);
            upsertCaseMarker(existing);
            renderCases();
            renderManualSelectors();
            renderStats();
            return existing;
        }
    }
    const id = requestedId || generateId("CASE", app.idCounters.case++),
        loc = randomPointInRadius(
            app.config.centerLat,
            app.config.centerLng,
            app.config.radiusKm,
        );
    const c = {
        id,
        caseNumber: textOr(commandValue(overrides, "caseNumber", "number"), `C-${id.split("-").at(-1)}`),
        status: numberOr(commandValue(overrides, "caseStatus", "status", "newStatus"), status),
        caseType: numberOr(commandValue(overrides, "caseType"),
            app.config.caseTypeMix === "mixed" && chance(20)
                ? enums.CaseType.RMS
                : enums.CaseType.Normal),
        lat: numberOr(commandValue(overrides, "latitude", "lat"), loc.lat),
        lng: numberOr(commandValue(overrides, "longitude", "lng"), loc.lng),
        createdTimeUtc: textOr(commandValue(overrides, "createdTimeUtc"), nowIso()),
        assignedSurveyorId: textOr(commandValue(overrides, "assignedSurveyorId", "surveyorId"), null),
        assignmentTimeUtc: textOr(commandValue(overrides, "assignmentTimeUtc"), null),
        arrivalTimeUtc: textOr(commandValue(overrides, "arrivalTimeUtc"), null),
        closedTimeUtc: textOr(commandValue(overrides, "closedTimeUtc"), null),
        cityId: numberOr(commandValue(overrides, "cityId"), app.config.cityId),
        zoneId: numberOr(commandValue(overrides, "zoneId"), app.config.zoneId),
        subzoneId: numberOr(commandValue(overrides, "subzoneId"), app.config.subzoneId),
        priority: textOr(commandValue(overrides, "priority"), chance(35) ? "High" : "Medium"),
    };
    app.cases.push(c);
    upsertCaseMarker(c);
    renderCases();
    renderManualSelectors();
    renderStats();
    emitCaseCreated(c).catch((err) =>
        log("Failed to publish case create", "error", { error: String(err) }),
    );
    return c;
}
async function emitSurveyorStatusEvent(
    s,
    prev,
    next,
    reasonCode = null,
    reasonText = null,
) {
    
    s.status = next;
    const payload = {
        surveyorId: s.id,
        name: s.name,
        previousStatus: prev ?? next,
        newStatus: next,
        status: next,
        caseType: s.caseType,
        latitude: s.lat,
        longitude: s.lng,
        createdTimeUtc: s.createdTimeUtc,
        assignedSurveyorId: s.assignedSurveyorId,
        vehicleType: s.vehicleType,
        assignedCaseCount: s.assignedCaseIds.length,
        cityId: s.cityId,
        zoneId: s.zoneId,
        subzoneId: s.subzoneId,
        reasonCode,
        reasonText,
    };
    await postJson(
        "/api/streaming/surveyor-events",
        buildEventEnvelope("SurveyorStatusChanged", "Surveyor", s.id, payload),
    );
    upsertSurveyorMarker(s);
    renderSurveyors();
    renderStats();
}
async function emitCaseCreated(c) {
    
    const p = {
        caseId: c.id,
        caseNumber: c.caseNumber,
        caseType: c.caseType,
        status: c.status,
        latitude: c.lat,
        longitude: c.lng,
        createdTimeUtc: c.createdTimeUtc,
        assignedSurveyorId: c.assignedSurveyorId,
        cityId: c.cityId,
        zoneId: c.zoneId,
        subzoneId: c.subzoneId,
        priority: c.priority,
    };
    await postJson(
        "/api/streaming/case-events",
        buildEventEnvelope("CaseCreated", "Case", c.id, p),
    );
}
async function emitCaseAssigned(c, s) {
    const p = {
        caseId: c.id,
        caseNumber: c.caseNumber,
        caseType: c.caseType,
        status: enums.CaseStatus.Assigned,
        latitude: c.lat,
        longitude: c.lng,
        vehicleType: s.vehicleType,
        assignedSurveyorId: s.id,
        assignedSurveyorName: s.name,
        assignmentTimeUtc: c.assignmentTimeUtc,
        createdTimeUtc: c.createdTimeUtc,
        cityId: c.cityId,
        zoneId: c.zoneId,
        subzoneId: c.subzoneId,
    };
    await postJson(
        "/api/streaming/case-events",
        buildEventEnvelope("CaseAssigned", "Case", c.id, p),
    );
}
async function emitCaseReassigned(c, prev, newS) {
    const p = {
        caseId: c.id,
        caseNumber: c.caseNumber,
        status: enums.CaseStatus.Assigned,
        previousSurveyorId: prev?.id || "",
        newSurveyorId: newS.id,
        reassignedAtUtc: nowIso(),
        reasonCode: "SIM_MATCHING",
        cityId: c.cityId,
        zoneId: c.zoneId,
        subzoneId: c.subzoneId,
        caseType: c.caseType,
        assignedSurveyorName: newS.name,
        assignmentTimeUtc: c.assignmentTimeUtc,
        createdTimeUtc: c.createdTimeUtc,
    };
    await postJson(
        "/api/streaming/case-events",
        buildEventEnvelope("CaseReassigned", "Case", c.id, p),
    );
}
async function emitCaseStatusChanged(c, prevStatus, newStatus) {
    
    const surveyorForName = app.surveyors.find((x) => x.id === c.assignedSurveyorId);
    const p = {
        caseId: c.id,
        caseNumber: c.caseNumber,
        previousStatus: prevStatus,
        newStatus,
        assignedSurveyorId: c.assignedSurveyorId,
        changedAtUtc: nowIso(),
        arrivalTimeUtc: c.arrivalTimeUtc,
        closedTimeUtc: c.closedTimeUtc,
        latitude: c.lat,
        longitude: c.lng,
        caseType: c.caseType,
        status: newStatus,
        assignedSurveyorName: surveyorForName?.name || c.assignedSurveyorId,
        assignmentTimeUtc: c.assignmentTimeUtc,
        createdTimeUtc: c.createdTimeUtc,
        cityId: c.cityId,
        zoneId: c.zoneId,
        subzoneId: c.subzoneId,

    };
    await postJson(
        "/api/streaming/case-events",
        buildEventEnvelope("CaseStatusChanged", "Case", c.id, p),
    );
}
async function emitSurveyorArrivedAtCase(c, s) {
    
    const p = {
        caseId: c.id,
        caseNumber: c.caseNumber,
        surveyorId: s.id,
        vehicleType: s.vehicleType,
        arrivalTimeUtc: c.arrivalTimeUtc,
        status: enums.CaseStatus.Arrived,
        caseType: c.caseType,
        latitude: c.lat,
        longitude: c.lng,
        assignedSurveyorId: c.assignedSurveyorId,
        assignedSurveyorName: s.name,
        assignmentTimeUtc: c.assignmentTimeUtc,
        createdTimeUtc: c.createdTimeUtc,
        cityId: c.cityId,
        zoneId: c.zoneId,
        subzoneId: c.subzoneId,
    };
    await postJson(
        "/api/streaming/case-events",
        buildEventEnvelope("SurveyorArrivedAtCase", "Case", c.id, p),
    );
}
function findAssignableSurveyor() {
    return (
        app.surveyors
            .filter(
                (s) =>
                    s.status === enums.SurveyorStatus.Active &&
                    s.assignedCaseIds.length < app.config.maxCasesPerSurveyor,
            )
            .sort((a, b) => a.assignedCaseIds.length - b.assignedCaseIds.length)[0] ||
        null
    );
}
async function prepareSurveyorForAssignedJourney(s) {
    if (s.status !== enums.SurveyorStatus.Active) {
        try {
            await emitSurveyorStatusEvent(
                s,
                s.status,
                enums.SurveyorStatus.Active,
                "SIM_ASSIGN_CONNECT",
                "Surveyor activated before assigned journey",
            );
        } catch (err) {
            s.status = enums.SurveyorStatus.Active;
            log(`Failed to publish activation for ${s.name}; continuing assigned journey`, "warn", {
                error: String(err),
            });
        }
    }
    if (!app.signalRStreamingEnabled) {
        app.signalRStreamingEnabled = true;
        renderSignalRToggle();
        log("SignalR streaming enabled for assigned journey", "warn");
    }
    try {
        await ensureSignalRConnection(s);
    } catch (err) {
        log(`SignalR connection failed for ${s.name}; REST fallback remains active`, "warn", {
            error: String(err),
        });
    }
}
async function assignCaseToSurveyor(c, s) {
    if (!s) return false;
    await prepareSurveyorForAssignedJourney(s);
    const prev = app.surveyors.find((x) => x.id === c.assignedSurveyorId);
    if (prev) {
        prev.assignedCaseIds = prev.assignedCaseIds.filter((x) => x !== c.id);
        if (prev.currentCaseId === c.id) prev.currentCaseId = null;
    }
    c.assignedSurveyorId = s.id;
    c.assignmentTimeUtc = nowIso();
    const prevStatus = c.status;
    c.status = enums.CaseStatus.Assigned;
    if (!s.assignedCaseIds.includes(c.id)) s.assignedCaseIds.push(c.id);
    
    // Only set currentCaseId and start journey if surveyor is not already traveling to another case
    const shouldStartJourney = !s.currentCaseId;
    if (shouldStartJourney) s.currentCaseId = c.id;
    
    renderSurveyors();
    renderCases();
    renderStats();
    if (prev) await emitCaseReassigned(c, prev, s);
    else await emitCaseAssigned(c, s);
    if (prevStatus !== enums.CaseStatus.Assigned)
        await emitCaseStatusChanged(c, prevStatus, enums.CaseStatus.Assigned);
    app.stopped = false;
    app.paused = false;
    
    // Only start journey to this case if surveyor is not already traveling to another case
    // The surveyor will pick up this case after completing the current one (see handleJourneyCompleted)
    if (shouldStartJourney) {
        await startJourneyToCase(s, c);
    } else {
        log(`Case ${c.caseNumber} queued for ${s.name} (currently traveling to another case)`, "info");
    }
    return true;
}
async function changeCaseStatus(c, next) {
    const prev = c.status;
    c.status = next;
    if (next === enums.CaseStatus.Arrived) c.arrivalTimeUtc = nowIso();
    if (next === enums.CaseStatus.Closed) c.closedTimeUtc = nowIso();
    await emitCaseStatusChanged(c, prev, next);
    renderCases();
    renderStats();
    upsertCaseMarker(c);
}
async function markCaseArrived(c, s) {
    c.arrivalTimeUtc = nowIso();
    const prev = c.status;
    c.status = enums.CaseStatus.Arrived;
    await emitSurveyorArrivedAtCase(c, s);
    await emitCaseStatusChanged(c, prev, enums.CaseStatus.Arrived);
    renderCases();
    renderStats();
    upsertCaseMarker(c);
}
async function buildRoute(origin, destination) {
    if (app.googleLoaded && app.directionsService) {
        try {
            const result = await app.directionsService.route({
                origin,
                destination,
                travelMode: google.maps.TravelMode.DRIVING,
                provideRouteAlternatives: false,
            });
            const pts = result.routes[0].overview_path.map((p) => ({
                lat: p.lat(),
                lng: p.lng(),
            }));
            if (pts.length > 1) return densifyPath(pts);
        } catch (err) {
            log("Google route failed, using line interpolation", "warn", {
                error: String(err),
            });
        }
    }
    return densifyPath([origin, destination]);
}
function haversineMeters(a, b) {
    const R = 6371000,
        toRad = (x) => (x * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat),
        dLng = toRad(b.lng - a.lng),
        sa =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(sa), Math.sqrt(1 - sa));
}
function densifyPath(points) {
    const dense = [];
    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i],
            b = points[i + 1],
            distanceM = haversineMeters(a, b),
            baseStep = Math.max(20, 90 / app.config.movementSpeedMultiplier),
            steps = Math.max(2, Math.ceil(distanceM / baseStep));
        for (let s = 0; s < steps; s++) {
            const t = s / steps;
            dense.push({
                lat: a.lat + (b.lat - a.lat) * t,
                lng: a.lng + (b.lng - a.lng) * t,
            });
        }
    }
    dense.push(points.at(-1));
    return dense;
}
function bearing(a, b) {
    if (!a || !b) return null;
    const toRad = (d) => (d * Math.PI) / 180,
        toDeg = (r) => (r * 180) / Math.PI;
    const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
    const x =
        Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
        Math.sin(toRad(a.lat)) *
        Math.cos(toRad(b.lat)) *
        Math.cos(toRad(b.lng - a.lng));
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
async function startJourneyToCase(s, c) {
    if (app.paused || app.stopped) return;
    s.currentCaseId = c.id;
    s.journeyId = generateId("JRN", app.idCounters.journey++);
    s.routePath = await buildRoute(
        { lat: s.lat, lng: s.lng },
        { lat: c.lat, lng: c.lng },
    );
    s.routeIndex = 0;
    drawPolylineForSurveyor(s);
    tickSurveyorJourney(s);
}
async function tickSurveyorJourney(s) {
    if (app.stopped || s.paused) return;
    if (app.paused) {
        setTimeout(() => tickSurveyorJourney(s), 500);
        return;
    }
    if (s.status !== enums.SurveyorStatus.Active) {
        if (app.config.autoLoopIdle) maybeIdleLoop(s);
        return;
    }
    if (!s.routePath?.length) return;
    const point = s.routePath[Math.min(s.routeIndex, s.routePath.length - 1)],
        next = s.routePath[Math.min(s.routeIndex + 1, s.routePath.length - 1)],
        currentCase = app.cases.find((x) => x.id === s.currentCaseId) || null;
    s.lat = point.lat;
    s.lng = point.lng;
    upsertSurveyorMarker(s);
    renderSurveyors();
    const payload = {
        surveyorId: s.id,
        latitude: point.lat,
        longitude: point.lng,
        heading: bearing(point, next),
        speed: 30 * app.config.movementSpeedMultiplier,
        accuracyMeters: app.config.accuracyMeters,
        locationTimestampUtc: nowIso(),
        status: s.status,
        vehicleType: s.vehicleType,
        assignedCaseCount: s.assignedCaseIds.length,
        currentCaseId: currentCase?.id || null,
        cityId: s.cityId,
        zoneId: s.zoneId,
        subzoneId: s.subzoneId,
        deviceId: `DEV-${s.id}`,
    };
    try {
        await sendLocationPayload(s, payload);
    } catch (err) {
        log(`Failed to send location for ${s.name}`, "error", {
            error: String(err),
        });
    }
    s.routeIndex++;
    if (s.routeIndex >= s.routePath.length) {
        await handleJourneyCompleted(s, currentCase);
        return;
    }
    const interval = Math.max(
        300,
        app.config.locationIntervalSec *
        1000 *
        (1 + rand(-app.config.randomJitterPct, app.config.randomJitterPct) / 100),
    );
    const t = setTimeout(() => tickSurveyorJourney(s), interval);
    app.timers.set(`surveyor-${s.id}`, t);
}
async function handleJourneyCompleted(s, c) {
    if (!c) {
        if (app.config.autoLoopIdle) return maybeIdleLoop(s);
        return;
    }
    const prev = c.status;
    c.status = enums.CaseStatus.Arrived;
    c.arrivalTimeUtc = nowIso();
    await emitSurveyorArrivedAtCase(c, s);
    await emitCaseStatusChanged(c, prev, enums.CaseStatus.Arrived);
    renderCases();
    renderStats();
    upsertCaseMarker(c);
    log(`${s.name} arrived at ${c.caseNumber}`, "success");
    setTimeout(async () => {
        const prev2 = c.status;
        c.status = enums.CaseStatus.Closed;
        c.closedTimeUtc = nowIso();
        await emitCaseStatusChanged(c, prev2, enums.CaseStatus.Closed);
        s.assignedCaseIds = s.assignedCaseIds.filter((x) => x !== c.id);
        if (s.currentCaseId === c.id) s.currentCaseId = null;
        renderSurveyors();
        renderCases();
        renderStats();
        upsertCaseMarker(c);
        const nextCase = app.cases.find(
            (x) =>
                x.assignedSurveyorId === s.id && x.status === enums.CaseStatus.Assigned,
        );
        if (nextCase) await startJourneyToCase(s, nextCase);
        else if (app.config.autoLoopIdle) maybeIdleLoop(s);
    }, app.config.closeDelayMs);
}
async function maybeIdleLoop(s) {
    if (
        app.stopped ||
        app.paused ||
        s.paused ||
        s.status !== enums.SurveyorStatus.Active ||
        s.currentCaseId
    )
        return;
    const dest = randomPointInRadius(
        app.config.centerLat,
        app.config.centerLng,
        app.config.radiusKm,
    );
    s.routePath = await buildRoute({ lat: s.lat, lng: s.lng }, dest);
    s.routeIndex = 0;
    s.journeyId = generateId("JRN", app.idCounters.journey++);
    drawPolylineForSurveyor(s);
    tickSurveyorJourney(s);
}
function markerIconForSurveyor(s) {
    const color =
        s.status === 1 ? "#22c55e" : s.status === 3 ? "#f59e0b" : "#ef4444";
    return {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: color,
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 2,
        scale: s.assignedCaseIds.length >= 3 ? 10 : 8,
    };
}
function markerIconForCase(c) {
    const colors = {
        1: "#3b82f6",
        2: "#f59e0b",
        3: "#22c55e",
        4: "#a855f7",
        5: "#ef4444",
        6: "#94a3b8",
    };
    return {
        path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
        fillColor: colors[c.status] || "#3b82f6",
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 1.5,
        scale: 5,
    };
}
function upsertSurveyorMarker(s) {
    if (!app.map || !window.google) return;
    let m = app.surveyorMarkers.get(s.id);
    if (!m) {
        m = new google.maps.Marker({
            map: app.map,
            title: s.name,
            label: {
                text: s.vehicleType === enums.VehicleType.Motorcycle ? "M" : "S",
                color: "#fff",
                fontSize: "10px",
            },
        });
        const iw = new google.maps.InfoWindow();
        m.addListener("click", () => {
            iw.setContent(
                `<div class="mono"><strong>${s.name}</strong><br/>${["", "Active", "Offline", "OnBreak"][s.status]} · ${s.vehicleType === 2 ? "Motorcycle" : "Car"}<br/>Cases: ${s.assignedCaseIds.length}<br/>Lat/Lng: ${s.lat.toFixed(6)}, ${s.lng.toFixed(6)}</div>`,
            );
            iw.open({ anchor: m, map: app.map });
        });
        app.surveyorMarkers.set(s.id, m);
    }
    m.setPosition({ lat: s.lat, lng: s.lng });
    m.setIcon(markerIconForSurveyor(s));
}
function upsertCaseMarker(c) {
    if (!app.map || !window.google) return;
    let m = app.caseMarkers.get(c.id);
    if (!m) {
        m = new google.maps.Marker({ map: app.map, title: c.caseNumber });
        const iw = new google.maps.InfoWindow();
        m.addListener("click", () => {
            iw.setContent(
                `<div class="mono"><strong>${c.caseNumber}</strong><br/>${Object.keys(enums.CaseStatus).find((k) => enums.CaseStatus[k] === c.status)} · ${c.caseType === 2 ? "RMS" : "Normal"}<br/>Assigned: ${c.assignedSurveyorId || "None"}<br/>Lat/Lng: ${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}</div>`,
            );
            iw.open({ anchor: m, map: app.map });
        });
        app.caseMarkers.set(c.id, m);
    }
    m.setPosition({ lat: c.lat, lng: c.lng });
    m.setIcon(markerIconForCase(c));
}
function drawPolylineForSurveyor(s) {
    if (!app.map || !window.google) return;
    const existing = app.paths.get(s.id);
    if (existing) existing.setMap(null);
    const poly = new google.maps.Polyline({
        path: s.routePath,
        geodesic: true,
        strokeColor: s.status === 1 ? "#57a6ff" : "#f59e0b",
        strokeOpacity: 0.85,
        strokeWeight: 3,
    });
    poly.setMap(app.map);
    app.paths.set(s.id, poly);
}
function renderSurveyors() {
    const tbody = document.getElementById("surveyorTableBody");
    tbody.innerHTML = "";
    app.surveyors.forEach((s) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><div><strong>${s.name}</strong></div><div class="mono">${s.id}</div></td><td><span class="badge ${s.status === 1 ? "active" : s.status === 2 ? "offline" : "break"}">${["", "Active", "Offline", "OnBreak"][s.status]}</span></td><td><span class="badge ${s.signalRState === "Connected" ? "active" : s.signalRState === "FallbackREST" ? "break" : "offline"}">${s.signalRState || "Disconnected"}</span></td><td>${s.vehicleType === 2 ? "Motorcycle" : "Car"}</td><td>${s.assignedCaseIds.length} / ${app.config.maxCasesPerSurveyor}</td><td class="mono">${s.currentCaseId || "-"}</td><td class="mono">${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}</td><td class="mono">${s.journeyId || "-"}</td><td><div class="row-actions"><button class="small-btn" data-action="pause" data-id="${s.id}">${s.paused ? "Resume" : "Pause"}</button><button class="small-btn" data-action="disconnect" data-id="${s.id}">Disconnect</button><button class="small-btn" data-action="active" data-id="${s.id}">Active</button><button class="small-btn" data-action="break" data-id="${s.id}">Break</button><button class="small-btn" data-action="offline" data-id="${s.id}">Offline</button></div></td>`;
        tbody.appendChild(tr);
    });
    tbody
        .querySelectorAll("button")
        .forEach((btn) => (btn.onclick = onSurveyorAction));
}
async function onSurveyorAction(ev) {
    const s = app.surveyors.find((x) => x.id === ev.target.dataset.id);
    if (!s) return;
    const action = ev.target.dataset.action;
    if (action === "pause") {
        s.paused = !s.paused;
        if (!s.paused) tickSurveyorJourney(s);
        renderSurveyors();
        return;
    }
    if (action === "disconnect") {
        try {
            await s.connection?.stop();
        } catch { }
        s.signalRState = "Disconnected";
        renderSurveyors();
        return;
    }
    const map = { active: 1, break: 3, offline: 2 };
    if (map[action]) {
        await emitSurveyorStatusEvent(
            s,
            s.status,
            map[action],
            `SIM_${action.toUpperCase()}`,
            "Manual simulator status change",
        );
        if (s.status === 1 && !s.currentCaseId && app.config.autoLoopIdle)
            maybeIdleLoop(s);
    }
}
function renderCases() {
    const tbody = document.getElementById("caseTableBody");
    tbody.innerHTML = "";
    app.cases.forEach((c) => {
        const badgeClass =
            c.status === 1
                ? "case-registered"
                : c.status === 2
                    ? "case-assigned"
                    : c.status === 3
                        ? "case-arrived"
                        : c.status === 4
                            ? "case-closed"
                            : c.status === 5
                                ? "case-rejected"
                                : "case-duplicate";
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><div><strong>${c.caseNumber}</strong></div><div class="mono">${c.id}</div></td><td><span class="badge ${badgeClass}">${Object.keys(enums.CaseStatus).find((k) => enums.CaseStatus[k] === c.status)}</span></td><td>${c.caseType === 2 ? "RMS" : "Normal"}</td><td class="mono">${c.assignedSurveyorId || "-"}</td><td class="mono">${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}</td><td class="mono">Created: ${shortTs(c.createdTimeUtc)}<br/>Assigned: ${shortTs(c.assignmentTimeUtc)}<br/>Arrived: ${shortTs(c.arrivalTimeUtc)}<br/>Closed: ${shortTs(c.closedTimeUtc)}</td>`;
        tbody.appendChild(tr);
    });
}
const shortTs = (v) => (v ? new Date(v).toLocaleTimeString() : "-");
function renderManualSelectors() {
    document.getElementById("manualSurveyorSelect").innerHTML = app.surveyors
        .map(
            (s) =>
                `<option value="${s.id}">${s.name} (${["", "Active", "Offline", "OnBreak"][s.status]})</option>`,
        )
        .join("");
    document.getElementById("manualCaseSelect").innerHTML = app.cases
        .map(
            (c) =>
                `<option value="${c.id}">${c.caseNumber} (${Object.keys(enums.CaseStatus).find((k) => enums.CaseStatus[k] === c.status)})</option>`,
        )
        .join("");
}
function renderStats() {
    document.getElementById("statSurveyors").textContent = app.surveyors.length;
    document.getElementById("statCases").textContent = app.cases.length;
    document.getElementById("statJourneys").textContent = app.surveyors.filter(
        (s) =>
            s.routePath?.length && s.routeIndex < s.routePath.length && !s.paused,
    ).length;
    document.getElementById("statSignalR").textContent = app.surveyors.filter(
        (s) => s.signalRState === "Connected",
    ).length;
    document.getElementById("statEvents").textContent = app.eventsSent;
    document.getElementById("statOpenCases").textContent = app.cases.filter((c) =>
        [1, 2, 3].includes(c.status),
    ).length;
    const err = document.getElementById("statErrors");
    if (err) err.textContent = app.errorCount;
    const seed = document.getElementById("statSeed");
    if (seed) seed.textContent = app.config?.simulatorSeed ?? "-";
}
async function initializeMap() {
    if (!app.config.googleMapsKey) {
        log(
            "Google Maps key missing. Route generation will use interpolation only.",
            "warn",
        );
        return;
    }
    if (app.googleLoaded) return;
    if (app.mapLoadingPromise) return app.mapLoadingPromise;
    app.mapLoadingPromise = (async () => {
        await new Promise((resolve, reject) => {
            window.__initSimulatorMap = () => resolve();
            const script = document.createElement("script");
            script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(app.config.googleMapsKey)}&callback=__initSimulatorMap`;
            script.async = true;
            script.defer = true;
            script.onerror = reject;
            document.head.appendChild(script);
        });
        app.googleLoaded = true;
        app.map = new google.maps.Map(document.getElementById("map"), {
            center: { lat: app.config.centerLat, lng: app.config.centerLng },
            zoom: 11,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
        });
        app.directionsService = new google.maps.DirectionsService();
        new google.maps.Circle({
            map: app.map,
            center: { lat: app.config.centerLat, lng: app.config.centerLng },
            radius: app.config.radiusKm * 1000,
            strokeColor: "#57a6ff",
            strokeOpacity: 0.6,
            strokeWeight: 1.2,
            fillColor: "#57a6ff",
            fillOpacity: 0.08,
        });
        log("Google Maps initialized", "success");
    })().finally(() => {
        app.mapLoadingPromise = null;
    });
    return app.mapLoadingPromise;
}
async function startSimulation() {
    collectConfig();
    resetRng();
    if (app.surveyors.length === 0 && app.cases.length === 0) {
        app.idCounters.surveyor = app.config.surveyorStartNumber || 1;
        app.idCounters.case = app.config.caseStartNumber || 1;
        app.idCounters.journey = 1;
    }
    app.stopped = false;
    app.paused = false;
    app.runId = crypto.randomUUID();
    await initializeMap();
    if (app.surveyors.length === 0) {
        for (let i = 0; i < app.config.surveyorActive; i++) createSurveyor(1);
        for (let i = 0; i < app.config.surveyorOffline; i++) createSurveyor(2);
        for (let i = 0; i < app.config.surveyorBreak; i++) createSurveyor(3);
        while (app.surveyors.length < app.config.surveyorCount) createSurveyor(1);
    }
    if (app.cases.length === 0) {
        for (let i = 0; i < app.config.caseCount; i++) {
            createCase(1);
            await sleep(app.config.caseCreationDelayMs);
        }
    }
    app.surveyors
        .filter(
            (s) => s.status === 1 && !s.currentCaseId && app.config.autoLoopIdle,
        )
        .forEach((s) => maybeIdleLoop(s));
    dispatchLoop();
    scheduleDashboardPulse();
    log("Simulation started", "success", { runId: app.runId });
}
async function dispatchLoop() {
    while (!app.stopped) {
        if (!app.paused) {
            const unassigned = app.cases.find(
                (c) => c.status === 1 && !c.assignedSurveyorId,
            );
            if (unassigned) {
                const s = findAssignableSurveyor();
                if (s) {
                    try {
                        await assignCaseToSurveyor(unassigned, s);
                    } catch (err) {
                        log("Auto assignment failed", "error", { error: String(err) });
                    }
                }
            }
        }
        await sleep(app.config.assignmentDelayMs);
    }
}
function avgResponseTimeSec() {
    const arr = app.cases
        .filter((c) => c.arrivalTimeUtc && c.assignmentTimeUtc)
        .map(
            (c) =>
                (new Date(c.arrivalTimeUtc) - new Date(c.assignmentTimeUtc)) / 1000,
        );
    return arr.length
        ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length)
        : 0;
}
function scheduleDashboardPulse() {
    clearInterval(app.metricsTimer);
    clearInterval(app.monitorTimer);
    app.metricsTimer = setInterval(() => {
        if (app.stopped || app.paused) return;
        log("Dashboard metrics pulse generated", "info", {
            totalSurveyors: app.surveyors.length,
            activeSurveyors: app.surveyors.filter((s) => s.status === 1).length,
            inactiveSurveyors: app.surveyors.filter((s) => s.status === 2).length,
            onBreakSurveyors: app.surveyors.filter((s) => s.status === 3).length,
            totalCases: app.cases.length,
            openCases: app.cases.filter((c) => [1, 2, 3].includes(c.status)).length,
            closedCases: app.cases.filter((c) => c.status === 4).length,
            avgResponseTimeSeconds: avgResponseTimeSec(),
            calculatedAtUtc: nowIso(),
        });
    }, 5000);
}
function pauseSimulation() {
    app.paused = true;
    log("Simulation paused", "warn");
}
function resumeSimulation() {
    app.paused = false;
    app.surveyors
        .filter(
            (s) =>
                !s.paused && s.routePath?.length && s.routeIndex < s.routePath.length,
        )
        .forEach((s) => tickSurveyorJourney(s));
    log("Simulation resumed", "success");
}
async function stopSimulation() {
    app.stopped = true;
    app.paused = false;
    clearInterval(app.metricsTimer);
    clearInterval(app.monitorTimer);
    for (const [, t] of app.timers) clearTimeout(t);
    app.timers.clear();
    for (const s of app.surveyors) {
        try {
            await s.connection?.stop();
        } catch { }
        s.signalRState = "Disconnected";
    }
    renderSurveyors();
    renderStats();
    log("Simulation stopped", "warn");
}
async function resetState() {
    await stopSimulation();
    app.surveyors = [];
    app.cases = [];
    app.eventsSent = 0;
    app.runId = null;
    app.idCounters = { surveyor: app.config.surveyorStartNumber || 1, case: app.config.caseStartNumber || 1, journey: 1 };
    app.errorCount = 0;
    app.logs = [];
    resetRng();
    for (const m of app.surveyorMarkers.values()) m.setMap(null);
    app.surveyorMarkers.clear();
    for (const m of app.caseMarkers.values()) m.setMap(null);
    app.caseMarkers.clear();
    for (const p of app.paths.values()) p.setMap(null);
    app.paths.clear();
    document.getElementById("logBox").innerHTML = "";
    renderSurveyors();
    renderCases();
    renderManualSelectors();
    renderStats();
    log("Simulator reset", "info");
}
function readManualPayloadOverride() {
    const raw = document.getElementById("manualPayloadJson")?.value?.trim();
    if (!raw) return {};
    try { return JSON.parse(raw); }
    catch (err) { log("Invalid manual payload JSON override", "error", { error: String(err), raw }); return {}; }
}
function mergePayloadOverrides(obj) {
    const extra = readManualPayloadOverride();
    Object.assign(obj, extra);
    return obj;
}
function resolveSurveyorFromManualText() {
    const text = document.getElementById("manualSurveyorText")?.value?.trim();
    const selected = document.getElementById("manualSurveyorSelect")?.value;
    if (!text) return app.surveyors.find((x) => x.id === selected) || null;
    return app.surveyors.find((s) => s.id === text || s.name === text || s.id.includes(text) || s.name.toLowerCase().includes(text.toLowerCase())) || null;
}
function resolveCaseFromManualText() {
    const text = document.getElementById("manualCaseText")?.value?.trim();
    const selected = document.getElementById("manualCaseSelect")?.value;
    if (!text) return app.cases.find((x) => x.id === selected) || null;
    return app.cases.find((c) => c.id === text || c.caseNumber === text || c.id.includes(text) || c.caseNumber.includes(text)) || null;
}
function startRuntimeMonitor() {
    clearInterval(app.monitorTimer);
    app.lastMonitorTick = performance.now();
    app.monitorTimer = setInterval(() => {
        const now = performance.now();
        const lag = Math.max(0, Math.round(now - app.lastMonitorTick - 2000));
        app.lastMonitorTick = now;
        const lagEl = document.getElementById("runtimeLag");
        if (lagEl) lagEl.textContent = `Loop delay: ${lag} ms`;
        const health = document.getElementById("runtimeHealth");
        const pendingTimers = app.timers.size;
        if (lag > 1500 || pendingTimers > Math.max(500, app.config.concurrentJourneyLimit * 3)) {
            if (health) health.textContent = "Health: Browser under pressure";
            log("Browser runtime pressure detected. Consider reducing surveyors, lowering route density, or increasing location interval.", "warn", { lagMs: lag, activeTimers: pendingTimers, surveyors: app.surveyors.length });
        } else if (health) health.textContent = "Health: OK";
    }, 2000);
}
window.addEventListener("error", (event) => log("Unhandled browser error", "error", { message: event.message, source: event.filename, line: event.lineno, column: event.colno }));
window.addEventListener("unhandledrejection", (event) => log("Unhandled promise rejection", "error", { reason: String(event.reason?.stack || event.reason) }));

function attachEvents() {
    document.getElementById("btnStart").onclick = startSimulation;
    document.getElementById("btnPause").onclick = pauseSimulation;
    document.getElementById("btnResume").onclick = resumeSimulation;
    document.getElementById("btnStop").onclick = stopSimulation;
    document.getElementById("btnReset").onclick = resetState;
    document.getElementById("btnToggleSignalR").onclick = toggleSignalRStreaming;
    document.getElementById("btnApplyConfig").onclick = () => {
        collectConfig();
        log("Configuration applied", "success", app.config);
        connectSimulatorControl(true);
        if (app.map) {
            app.map.setCenter({
                lat: app.config.centerLat,
                lng: app.config.centerLng,
            });
            app.map.setZoom(11);
        } else {
            initializeMap().catch((err) =>
                log("Failed to initialize map", "error", { error: String(err) }),
            );
        }
    };
    document.getElementById("btnLoadDefaults").onclick = () => {
        app.config = { ...defaultConfig };
        fillConfig(app.config);
        saveConfig();
        log("Defaults loaded", "info");
    };
    document.getElementById("btnExportConfig").onclick = () => {
        collectConfig();
        navigator.clipboard.writeText(JSON.stringify(app.config, null, 2));
        log("Configuration copied to clipboard", "success");
    };
    document.getElementById("btnImportConfig").onclick = () => {
        const raw = prompt("Paste JSON config");
        if (!raw) return;
        try {
            app.config = { ...defaultConfig, ...JSON.parse(raw) };
            fillConfig(app.config);
            saveConfig();
            log("Configuration imported", "success");
        } catch (err) {
            log("Invalid config JSON", "error", { error: String(err) });
        }
    };
    document.getElementById("cfgGeoPreset").onchange = (e) => {
        collectConfig();
        applyPreset(e.target.value);
    };
    document.getElementById("btnCreateSurveyor").onclick = () =>
        createSurveyor(1);
    document.getElementById("btnCreateCase").onclick = () => createCase(1);
    document.getElementById("btnChangeSurveyorStatus").onclick = async () => {
        const s = app.surveyors.find(
            (x) => x.id === document.getElementById("manualSurveyorSelect").value,
        );
        if (!s) return;
        await emitSurveyorStatusEvent(
            s,
            s.status,
            Number(document.getElementById("manualSurveyorStatus").value),
            "MANUAL_SIM_UI",
            "Manual simulator action",
        );
    };
    document.getElementById("btnChangeCaseStatus").onclick = async () => {
        const c = app.cases.find(
            (x) => x.id === document.getElementById("manualCaseSelect").value,
        );
        if (!c) return;
        await changeCaseStatus(c, Number(document.getElementById("manualCaseStatus").value));
    };
    document.getElementById("btnAssignCase").onclick = async () => {
        const c = app.cases.find(
            (x) => x.id === document.getElementById("manualCaseSelect").value,
        ),
            s = app.surveyors.find(
                (x) => x.id === document.getElementById("manualSurveyorSelect").value,
            );
        if (c && s) await assignCaseToSurveyor(c, s);
    };
    document.getElementById("btnReassignCase").onclick = async () => {
        const c = app.cases.find(
            (x) => x.id === document.getElementById("manualCaseSelect").value,
        ),
            s = app.surveyors.find(
                (x) => x.id === document.getElementById("manualSurveyorSelect").value,
            );
        if (c && s) await assignCaseToSurveyor(c, s);
    };
    document.getElementById("btnArriveCase").onclick = async () => {
        const c = app.cases.find(
            (x) => x.id === document.getElementById("manualCaseSelect").value,
        );
        if (!c) return;
        const s = app.surveyors.find(
            (x) =>
                x.id ===
                (c.assignedSurveyorId ||
                    document.getElementById("manualSurveyorSelect").value),
        );
        if (!s) return;
        await markCaseArrived(c, s);
    };
    document.getElementById("btnCloseCase").onclick = async () => {
        const c = app.cases.find(
            (x) => x.id === document.getElementById("manualCaseSelect").value,
        );
        if (!c) return;
        await changeCaseStatus(c, enums.CaseStatus.Closed);
    };
    const clearLogsBtn = document.getElementById("btnClearLogs");
    if (clearLogsBtn) clearLogsBtn.onclick = () => { app.logs = []; app.errorCount = 0; document.getElementById("logBox").innerHTML = ""; renderStats(); };
    const copyLogsBtn = document.getElementById("btnCopyLogs");
    if (copyLogsBtn) copyLogsBtn.onclick = () => { navigator.clipboard.writeText(JSON.stringify(app.logs, null, 2)); log("Logs copied to clipboard", "success"); };
    document.getElementById("btnManualFindTargets").onclick = () => {
        const s = resolveSurveyorFromManualText();
        const c = resolveCaseFromManualText();
        log("Manual target lookup completed", s || c ? "success" : "warn", { surveyor: s?.id || null, case: c?.id || null });
    };
    document.getElementById("btnManualCreateCaseWithText").onclick = async () => {
        const idText = getStr("manualCaseText").trim();
        const c = createCase(1);
        if (idText) { c.id = idText.startsWith("CASE") ? idText : `CASE-${idText}`; c.caseNumber = idText.startsWith("C-") ? idText : idText; }
        mergePayloadOverrides(c);
        renderCases(); renderManualSelectors(); upsertCaseMarker(c);
        log("Manual case created with free-text identity", "success", { caseId: c.id, caseNumber: c.caseNumber });
    };
    document.getElementById("btnManualCreateSurveyorWithText").onclick = async () => {
        const idText = getStr("manualSurveyorText").trim();
        const s = createSurveyor(Number(document.getElementById("manualSurveyorStatus").value));
        if (idText) { s.id = idText.startsWith("SVY") ? idText : `SVY-${idText}`; s.name = `Surveyor ${idText}`; }
        mergePayloadOverrides(s);
        renderSurveyors(); renderManualSelectors(); upsertSurveyorMarker(s);
        log("Manual surveyor created with free-text identity", "success", { surveyorId: s.id, name: s.name });
    };
    document.getElementById("btnManualApplyCaseStatusText").onclick = async () => {
        const c = resolveCaseFromManualText();
        if (!c) return log("Manual case target was not found", "error", { text: getStr("manualCaseText") });
        mergePayloadOverrides(c);
        const prev = c.status, next = Number(document.getElementById("manualCaseStatus").value);
        c.status = next; if (next === 3) c.arrivalTimeUtc = nowIso(); if (next === 4) c.closedTimeUtc = nowIso();
        await emitCaseStatusChanged(c, prev, next); renderCases(); renderStats(); upsertCaseMarker(c);
        log("Manual free-text case status applied", "success", { caseId: c.id, previousStatus: prev, newStatus: next });
    };
    document.getElementById("btnManualApplySurveyorStatusText").onclick = async () => {
        const s = resolveSurveyorFromManualText();
        if (!s) return log("Manual surveyor target was not found", "error", { text: getStr("manualSurveyorText") });
        mergePayloadOverrides(s);
        await emitSurveyorStatusEvent(s, s.status, Number(document.getElementById("manualSurveyorStatus").value), "MANUAL_FREE_TEXT", "Manual free-text simulator action");
        log("Manual free-text surveyor status applied", "success", { surveyorId: s.id });
    };
    document.getElementById("btnManualSendLocationText").onclick = async () => {
        const s = resolveSurveyorFromManualText();
        if (!s) return log("Manual surveyor target was not found for location payload", "error", { text: getStr("manualSurveyorText") });
        mergePayloadOverrides(s);
        const payload = { surveyorId: s.id, latitude: s.lat, longitude: s.lng, heading: 0, speed: 0, accuracyMeters: app.config.accuracyMeters, locationTimestampUtc: nowIso(), status: s.status, vehicleType: s.vehicleType, assignedCaseCount: s.assignedCaseIds.length, currentCaseId: s.currentCaseId || null, cityId: s.cityId, zoneId: s.zoneId, subzoneId: s.subzoneId, deviceId: `DEV-${s.id}` };
        Object.assign(payload, readManualPayloadOverride());
        await sendLocationPayload(s, payload);
        log("Manual one-shot location payload sent", "success", payload);
    };

}
function init() {
    app.config = loadConfig();
    fillConfig(app.config);
    attachEvents();
    renderSurveyors();
    renderCases();
    renderStats();
    renderManualSelectors();
    startRuntimeMonitor();
    renderSignalRToggle();
    log("Simulator loaded. Apply configuration and start when ready.", "info");
    initializeMap().catch((err) =>
        log("Failed to initialize map", "error", { error: String(err) }),
    );
    connectSimulatorControl();
}
document.addEventListener("DOMContentLoaded", init);
