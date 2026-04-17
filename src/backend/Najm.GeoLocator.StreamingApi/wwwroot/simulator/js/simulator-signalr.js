window.simSignalR = {
  connection: null,
  async ensure(){
    if(window.signalR === undefined){
      throw new Error('SignalR browser library not loaded.');
    }
    if(this.connection) return this.connection;

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(window.simulatorConfig.signalRUrl)
      .withAutomaticReconnect()
      .build();

    await this.connection.start();
    return this.connection;
  },
  async sendLocation(payload){
    const connection = await this.ensure();
      await connection.invoke('PublishSurveyorLocation', payload);
  }
}
