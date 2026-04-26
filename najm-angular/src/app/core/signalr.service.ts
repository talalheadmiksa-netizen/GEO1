import { Injectable, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import {  Subject } from 'rxjs';
import { AppConfigService } from './app-config.service';
import { RealtimeEnvelope } from '../models/realtime.models';
import { ConnectionStateService } from './services/connection-state.service';

@Injectable({ providedIn: 'root' })
export class SignalRService {
  private readonly configService = inject(AppConfigService);
  private readonly connectionStateService:ConnectionStateService = inject(ConnectionStateService)
  private readonly queueSubject = new Subject<RealtimeEnvelope<unknown>>();
  private connection?: signalR.HubConnection;

  readonly messages$ = this.queueSubject.asObservable();
 

  async connect(): Promise<void> {
    if (this.connection?.state === signalR.HubConnectionState.Connected) return;

    this.connectionStateService.setStatus('connecting')
    const cfg = await this.configService.load();
    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(cfg.signalRBaseUrl)
      .withAutomaticReconnect()
      .build();

    this.connection.on('mapUpdate', (message: RealtimeEnvelope<unknown>) => this.queueSubject.next(message));
    this.connection.on('dashboardUpdate', (message: RealtimeEnvelope<unknown>) => this.queueSubject.next(message));
    this.connection.onclose(() => this.connectionStateService.setStatus('disconnected'));
    this.connection.onreconnected(() =>  this.connectionStateService.setStatus('connected'));

    await this.connection.start();
    this.connectionStateService.setStatus('connected')
    await this.connection.invoke("JoinDefaultGroups");
  }

  async disconnect(): Promise<void> {
    if (!this.connection) return;

    try {
      
this.connectionStateService.setStatus('disconnected')
      // Stop the connection gracefully
      await this.connection.stop();

      // Optional: remove handlers if you plan to reuse the instance
      this.connection.off('mapUpdate');
      this.connection.off('dashboardUpdate');

     this.connectionStateService.setStatus('disconnected')
    } catch (error) {
      console.error('Error while disconnecting:', error);
      this.connectionStateService.setStatus('disconnected')
    }
  }

}
