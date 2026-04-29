import {
  Component,
  ViewChild,
  ViewContainerRef,
  AfterViewInit,
} from "@angular/core";

import { CommonModule } from "@angular/common";
import { ModalRef } from "./modal-ref";
import { ModalConfig } from "./modal.config";

@Component({
  selector: "app-model",
  standalone: true,
  imports: [CommonModule],
  templateUrl: './model.component.html',
})
export class ModelComponent implements AfterViewInit {
  @ViewChild("container", { read: ViewContainerRef, static: true })
  viewContainer!: ViewContainerRef;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config!: ModalConfig<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  modalRef!: ModalRef<any>;

  isOpen = false;

  ngAfterViewInit() {
    setTimeout(() => {
      this.isOpen = true;
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  close(result?: any) {
    this.modalRef.close(result);
  }

  onBackdropClick() {
    this.close(null);
  }

  // @HostListener('document:keydown.escape')
  // onEsc() {
  //   this.close(null);
  // }

  get sizeClass() {
    switch (this.config?.size) {
      case "sm":
        return "max-w-sm";
      case "md":
        return "max-w-md";
      case "lg":
        return "max-w-2xl";
      case "xl":
        return "max-w-4xl";
      case "full":
        return "w-screen h-screen";
      default:
        return "max-w-md";
    }
  }
}
