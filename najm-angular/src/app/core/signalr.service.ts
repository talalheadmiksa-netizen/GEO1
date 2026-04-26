import { Injectable, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import {  Subject } from 'rxjs';
import { AppConfigService } from './app-config.service';
import { RealtimeEnvelope } from '../models/realtime.models';
import { ConnectionStateService } from './services/connection-state.service';
import { ToastService } from '../ui-system/toast/toast.service';

@Injectable({ providedIn: 'root' })
export class SignalRService {
  private readonly configService = inject(AppConfigService);
  private readonly connectionStateService: ConnectionStateService = inject(ConnectionStateService);
  private readonly toast = inject(ToastService);
  private readonly queueSubject = new Subject<RealtimeEnvelope<unknown>>();
  private connection?: signalR.HubConnection;
  private _reconnectingToastShown = false;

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
    this.connection.onreconnecting(() => {
      this.connectionStateService.setStatus('disconnected');
      if (!this._reconnectingToastShown) {
        this._reconnectingToastShown = true;
        this.toast.warning('Attempting to reconnect...', 'Connection Lost');
      }
    });
    this.connection.onreconnected(() => {
      this._reconnectingToastShown = false;
      this.connectionStateService.setStatus('connected');
      this.toast.success('You are back online.', 'Reconnected');
    });
    this.connection.onclose(() => {
      this._reconnectingToastShown = false;
      this.connectionStateService.setStatus('disconnected');
      this.toast.error('Real-time connection lost.', 'Disconnected');
    });

    await this.connection.start();
    this.connectionStateService.setStatus('connected');
    this.toast.success('Real-time connection established.', 'Connected');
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
