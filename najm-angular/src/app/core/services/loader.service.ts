import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoaderService {
  private progressSubject = new BehaviorSubject<number>(0);
  progress$ = this.progressSubject.asObservable();

  private requestCount = 0;
  private interval: ReturnType<typeof setInterval> | null = null;
  private progressValue = 0;

  // ------------------------
  // START (called per API)
  // ------------------------
  start(_isSlient = false) {
    this.requestCount++;

    if (this.requestCount === 1) {
      this.beginProgress();
    }
  }

  // ------------------------
  // COMPLETE (called per API)
  // ------------------------
  complete() {
    this.requestCount--;

    if (this.requestCount <= 0) {
      this.requestCount = 0;
      this.finishProgress();
    }
  }

  // ------------------------
  // PROGRESS ANIMATION START
  // ------------------------
  private beginProgress() {
    this.progressValue = 0;
    this.progressSubject.next(0);

    clearInterval(this.interval ?? undefined);

    this.interval = setInterval(() => {
      if (this.progressValue < 90) {
        this.progressValue += Math.random() * 5;
        this.progressSubject.next(this.progressValue);
      }
    }, 200);
  }

  // ------------------------
  // PROGRESS FINISH
  // ------------------------
  private finishProgress() {
    clearInterval(this.interval ?? undefined);

    this.progressSubject.next(100);

    setTimeout(() => {
      this.progressSubject.next(0);
    }, 300);
  }
}
