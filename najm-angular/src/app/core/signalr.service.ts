import { Injectable, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject, Subject } from 'rxjs';
import { AppConfigService } from './app-config.service';
import { RealtimeEnvelope } from '../models/realtime.models';

@Injectable({ providedIn: 'root' })
export class SignalRService {
  private readonly configService = inject(AppConfigService);
  private readonly queueSubject = new Subject<RealtimeEnvelope<unknown>>();
  public readonly statusSubject = new BehaviorSubject<'disconnected' | 'connecting' | 'connected'>('disconnected');
  private connection?: signalR.HubConnection;

  readonly messages$ = this.queueSubject.asObservable();
  readonly status$ = this.statusSubject.asObservable();

  async connect(): Promise<void> {
    if (this.connection?.state === signalR.HubConnectionState.Connected) return;

    this.statusSubject.next('connecting');
    const cfg = await this.configService.load();
    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(cfg.signalRBaseUrl)
      .withAutomaticReconnect()
      .build();

    this.connection.on('mapUpdate', (message: RealtimeEnvelope<unknown>) => this.queueSubject.next(message));
    this.connection.on('dashboardUpdate', (message: RealtimeEnvelope<unknown>) => this.queueSubject.next(message));
    this.connection.onclose(() => this.statusSubject.next('disconnected'));
    this.connection.onreconnected(() => this.statusSubject.next('connected'));

    await this.connection.start();
    this.statusSubject.next('connected');
    await this.connection.invoke("JoinDefaultGroups");
  }

  async disconnect(): Promise<void> {
    if (!this.connection) return;

    try {
      this.statusSubject.next('disconnected');

      // Stop the connection gracefully
      await this.connection.stop();

      // Optional: remove handlers if you plan to reuse the instance
      this.connection.off('mapUpdate');
      this.connection.off('dashboardUpdate');

      this.statusSubject.next('disconnected');
    } catch (error) {
      console.error('Error while disconnecting:', error);
      this.statusSubject.next('disconnected');
    }
  }

}
