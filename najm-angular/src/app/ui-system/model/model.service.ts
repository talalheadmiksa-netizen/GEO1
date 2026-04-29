import {
  ApplicationRef,
  createComponent,
  EnvironmentInjector,
  inject,
  Injectable,
  Injector,
} from '@angular/core';
import { ModalRef } from './modal-ref';
import { ModalConfig } from './modal.config';
import { MODAL_DATA, MODAL_REF } from './modal.tokens';
import { ModelComponent } from './model.component';

@Injectable({
  providedIn: 'root',
})
export class ModelService {
  private appRef: ApplicationRef = inject(ApplicationRef);
  private environmentInjector: EnvironmentInjector = inject(EnvironmentInjector);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  open<T, R = any>(config: ModalConfig<T>): ModalRef<R> {
    const modalRef = new ModalRef<R>();

    const childInjector = Injector.create({
      parent: this.environmentInjector,
      providers: [
        { provide: MODAL_DATA, useValue: config.data },
        { provide: MODAL_REF, useValue: modalRef },
      ],
    });

    const componentRef = createComponent(ModelComponent, {
      environmentInjector: this.environmentInjector,
    });

    componentRef.instance.config = config;
    componentRef.instance.modalRef = modalRef;

    document.body.appendChild(componentRef.location.nativeElement);
    this.appRef.attachView(componentRef.hostView);

    const viewContainer = componentRef.instance.viewContainer;

    viewContainer.clear();

    const contentRef = createComponent(config.component, {
      environmentInjector: this.environmentInjector,
      elementInjector: childInjector,
    });

    viewContainer?.insert(contentRef.hostView);

    modalRef._registerOnClose(() => {
      this.appRef.detachView(componentRef.hostView);
      componentRef.destroy();
    });

    return modalRef;
  }
}
