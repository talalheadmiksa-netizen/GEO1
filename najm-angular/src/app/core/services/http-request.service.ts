import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { from, Observable, switchMap } from 'rxjs';
import { AppConfigService } from '..';

@Injectable({
  providedIn: 'root'
})
export class HttpRequestService {
  private http = inject(HttpClient);
  private configService = inject(AppConfigService);

  private baseUrl$ = from(this.configService.load());

  private buildUrl(cfg: { apiBaseUrl: string }, path: string) {
    return `${cfg.apiBaseUrl}${path}`;
  }

  get<T>(path: string, options?: { params?: HttpParams | Record<string, string> }): Observable<T> {
    return this.baseUrl$.pipe(
      switchMap(cfg =>
        this.http.get<T>(this.buildUrl(cfg, path), {
        params: options?.params
      })
      )
    );
  }

  post<T>(path: string, body?: unknown): Observable<T> {
    return this.baseUrl$.pipe(
      switchMap(cfg =>
        this.http.post<T>(this.buildUrl(cfg, path), body)
      )
    );
  }

  put<T>(path: string, body?: unknown): Observable<T> {
    return this.baseUrl$.pipe(
      switchMap(cfg =>
        this.http.put<T>(this.buildUrl(cfg, path), body)
      )
    );
  }

  delete<T>(path: string): Observable<T> {
    return this.baseUrl$.pipe(
      switchMap(cfg =>
        this.http.delete<T>(this.buildUrl(cfg, path))
      )
    );
  }

   patch<T>(path: string, body?: unknown): Observable<T> {
    return this.baseUrl$.pipe(
      switchMap(cfg =>
        this.http.patch<T>(this.buildUrl(cfg, path), body)
      )
    );
  }
}