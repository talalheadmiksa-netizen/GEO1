window.simulatorConfig = {
  apiBaseUrl: localStorage.getItem('sim_api_base') || window.location.origin,
  signalRUrl: localStorage.getItem('sim_signalr_url') || `${window.location.origin}/hubs/ingestion/surveyor-location`,
  geography: localStorage.getItem('sim_geography') || 'Jordan',
  locationUpdateIntervalMs: parseInt(localStorage.getItem('sim_update_interval') || '1500', 10),
  totalJourneys: parseInt(localStorage.getItem('sim_total_journeys') || '50', 10)
};

window.saveSimulatorConfig = function(cfg){
  Object.assign(window.simulatorConfig, cfg);
  localStorage.setItem('sim_api_base', window.simulatorConfig.apiBaseUrl);
  localStorage.setItem('sim_signalr_url', window.simulatorConfig.signalRUrl);
  localStorage.setItem('sim_geography', window.simulatorConfig.geography);
  localStorage.setItem('sim_update_interval', String(window.simulatorConfig.locationUpdateIntervalMs));
  localStorage.setItem('sim_total_journeys', String(window.simulatorConfig.totalJourneys));
}
