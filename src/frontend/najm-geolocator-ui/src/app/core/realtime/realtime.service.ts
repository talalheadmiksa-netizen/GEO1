import { Injectable, effect, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { UiStateService } from '../state/ui-state.service';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly state = inject(UiStateService);
  private connection?: signalR.HubConnection;
  private queue: Array<() => void> = [];
  private processing = false;

  async connect(): Promise<void> {
    if (this.connection) return;

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(environment.signalRHubUrl)
      .withAutomaticReconnect()
      .build();

    this.connection.on('mapUpdate', (message: any) => {
      this.queue.push(() => this.applyMapUpdate(message.payload ?? message));
      this.processQueue();
    });

    this.connection.on('dashboardUpdate', (message: any) => {
      this.queue.push(() => this.state.updateMetrics(message.payload ?? message));
      this.processQueue();
    });

    await this.connection.start();
    await this.connection.invoke('JoinGroup', 'map');
    await this.connection.invoke('JoinGroup', 'dashboard');
  }

  private async processQueue() {
    if (this.processing) return;
    this.processing = true;
    while (this.queue.length > 0) {
      const job = this.queue.shift();
      job?.();
      await new Promise(r => setTimeout(r, 0));
    }
    this.processing = false;
  }

  private applyMapUpdate(payload: any) {
    if (payload.surveyorId) {
      this.state.patchSurveyor({
        surveyorId: payload.surveyorId,
        latitude: payload.latitude,
        longitude: payload.longitude,
        status: payload.status,
        vehicleType: payload.vehicleType,
        assignedCaseCount: payload.assignedCaseCount
      });
      return;
    }

    if (payload.caseId) {
      this.state.patchCase({
        caseId: payload.caseId,
        caseNumber: payload.caseNumber,
        status: payload.newStatus ?? payload.status,
        assignedSurveyorId: payload.assignedSurveyorId,
        latitude: payload.latitude,
        longitude: payload.longitude
      });
    }
  }
}
