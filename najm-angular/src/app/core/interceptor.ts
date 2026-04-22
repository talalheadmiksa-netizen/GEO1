import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { LoaderService } from './loader.service';
import { finalize } from 'rxjs/operators';
import { SILENT_REQUEST } from './contextToken';

export const loaderInterceptor: HttpInterceptorFn = (req, next) => {
  const loader = inject(LoaderService);

  const isSilent = req.context.get(SILENT_REQUEST);

  if (!isSilent) {
    loader.start();
  }

  return next(req).pipe(
    finalize(() => {
      if (!isSilent) {
        loader.complete();
      }
    })
  );
};