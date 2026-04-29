import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs/internal/BehaviorSubject';

@Injectable({
  providedIn: 'root',
})
export class ConnectionStateService {
  private statusSubject = new BehaviorSubject<'disconnected' | 'connecting' | 'connected'>(
    'disconnected',
  );

  status$ = this.statusSubject.asObservable();

  get status() {
    return this.statusSubject.value;
  }

  setStatus(status: 'disconnected' | 'connecting' | 'connected') {
    this.statusSubject.next(status);
  }
}
