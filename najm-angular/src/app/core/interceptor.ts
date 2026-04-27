import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { LoaderService } from './loader.service';
import { finalize } from 'rxjs/operators';
import { SILENT_REQUEST } from './contextToken';
import { AuthService } from './auth.service';

export const loaderInterceptor: HttpInterceptorFn = (req, next) => {
  const loader = inject(LoaderService);
  const auth = inject(AuthService);

  const isSilent = req.context.get(SILENT_REQUEST);
  const token = auth.getToken();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  if (!isSilent) {
    loader.start();
  }

  return next(authReq).pipe(
    finalize(() => {
      if (!isSilent) {
        loader.complete();
      }
    })
  );
};
