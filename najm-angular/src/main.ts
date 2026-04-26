import { bootstrapApplication } from '@angular/platform-browser';
import { APP_INITIALIZER } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { AppComponent } from './app/app.component';
import { APP_ROUTES } from './app/app.routes';
import { loaderInterceptor } from './app/core/interceptor';
import { LanguageService } from './app/core/language.service';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(APP_ROUTES),
    provideAnimations(),
    provideHttpClient(withInterceptors([loaderInterceptor])),
    {
      provide: APP_INITIALIZER,
      useFactory: (ls: LanguageService) => () => ls.init(),
      deps: [LanguageService],
      multi: true,
    },
  ]
}).catch(console.error);
