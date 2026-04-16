window.simApi = {
  async post(path, payload){
    const response = await fetch(`${window.simulatorConfig.apiBaseUrl}${path}`, {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    if(!response.ok) throw new Error(`POST ${path} failed with ${response.status}`);
    return response;
  }
}
