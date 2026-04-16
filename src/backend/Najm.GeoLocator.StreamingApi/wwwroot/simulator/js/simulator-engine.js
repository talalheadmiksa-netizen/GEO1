window.simEngine = {
  running:false,
  logs:[],
  append(message){
    const line=`[${new Date().toLocaleTimeString()}] ${message}`;
    this.logs.unshift(line);
    const target=document.getElementById('log');
    if(target){ target.textContent = this.logs.slice(0,300).join('\n'); }
  },

  buildEnvelope(eventType, entityType, entityId, partitionKey, payload, sourceChannel='REST'){
    return {
      eventId: crypto.randomUUID().replaceAll('-',''),
      eventType,
      eventVersion:'1.0',
      occurredAtUtc:new Date().toISOString(),
      publishedAtUtc:new Date().toISOString(),
      source:{system:'GeoLocator.Simulator',channel:sourceChannel,clientType:'SimulatorHtml'},
      correlationId:crypto.randomUUID().replaceAll('-',''),
      causationId:null,
      partitionKey,
      entityType,
      entityId,
      payload
    };
  },

  async startSimulation(options){
    this.running = true;
    this.append(`Simulation started with ${options.totalJourneys} concurrent journeys.`);
    const jobs = [];
    for(let i=0;i<options.totalJourneys;i++){
      jobs.push(this.runJourney(i+1, options).catch(err => this.append(`Journey ${i+1} failed: ${err.message}`)));
    }
    await Promise.all(jobs);
    this.running = false;
    this.append('Simulation completed.');
  },

  async runJourney(index, options){
    const surveyorId=`SVY-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${String(index).padStart(6,'0')}`;
    const caseId=`CASE-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${String(index).padStart(6,'0')}`;
    const caseNumber=`C-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${String(index).padStart(6,'0')}`;

    const surveyorStart = routeGenerator.randomPoint(options.geography);
    const caseLocation = routeGenerator.randomPoint(options.geography);

    const surveyorEvent = this.buildEnvelope('SurveyorCreated','Surveyor',surveyorId,`surveyor-${surveyorId}`,{
      surveyorId,
      previousStatus:1,
      newStatus:1,
      vehicleType: index % 5 === 0 ? 'Motorcycle' : 'Car',
      assignedCaseCount:0,
      cityId:3, zoneId:7, subzoneId:10
    });

    const caseEvent = this.buildEnvelope('CaseCreated','Case',caseId,`case-${caseId}`,{
      caseId, caseNumber, caseType:'Normal', status:1,
      latitude:caseLocation.lat, longitude:caseLocation.lng,
      createdTimeUtc:new Date().toISOString(), cityId:3, zoneId:7, subzoneId:10
    });

    await simApi.post('/api/streaming/surveyor-events', surveyorEvent);
    await simApi.post('/api/streaming/case-events', caseEvent);
    this.append(`Journey ${index}: created surveyor ${surveyorId} and case ${caseNumber}.`);

    const assignEvent = this.buildEnvelope('CaseAssigned','Case',caseId,`case-${caseId}`,{
      caseId, caseNumber, caseType:'Normal', status:2,
      latitude:caseLocation.lat, longitude:caseLocation.lng,
      assignedSurveyorId:surveyorId,
      assignedSurveyorName:`Surveyor ${index}`,
      assignmentTimeUtc:new Date().toISOString(),
      createdTimeUtc:new Date().toISOString(),
      cityId:3, zoneId:7, subzoneId:10
    });

    await simApi.post('/api/streaming/case-events', assignEvent);

    const route = routeGenerator.buildRoute(surveyorStart, caseLocation, 24);
    for(let step=0; step<route.length; step++){
      const point = route[step];
      const locationEnvelope = this.buildEnvelope('SurveyorLocationUpdated','Surveyor',surveyorId,`surveyor-${surveyorId}`,{
        surveyorId,
        latitude:point.lat,
        longitude:point.lng,
        locationTimestampUtc:new Date().toISOString(),
        status:1,
        vehicleType:index % 5 === 0 ? 'Motorcycle' : 'Car',
        assignedCaseCount:1,
        currentCaseId:caseId,
        cityId:3, zoneId:7, subzoneId:10
      }, 'SignalR');

      await simSignalR.sendLocation(locationEnvelope);
      await new Promise(r => setTimeout(r, options.locationUpdateIntervalMs));
    }

    const arrivedEvent = this.buildEnvelope('CaseStatusChanged','Case',caseId,`case-${caseId}`,{
      caseId, caseNumber, previousStatus:2, newStatus:3,
      assignedSurveyorId:surveyorId, changedAtUtc:new Date().toISOString(),
      arrivalTimeUtc:new Date().toISOString(),
      latitude:caseLocation.lat, longitude:caseLocation.lng
    });
    await simApi.post('/api/streaming/case-events', arrivedEvent);

    await new Promise(r => setTimeout(r, 4000));

    const closedEvent = this.buildEnvelope('CaseStatusChanged','Case',caseId,`case-${caseId}`,{
      caseId, caseNumber, previousStatus:3, newStatus:4,
      assignedSurveyorId:surveyorId, changedAtUtc:new Date().toISOString(),
      closedTimeUtc:new Date().toISOString(),
      latitude:caseLocation.lat, longitude:caseLocation.lng
    });
    await simApi.post('/api/streaming/case-events', closedEvent);
    this.append(`Journey ${index}: case ${caseNumber} completed.`);
  }
}
