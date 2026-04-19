import {
  Component,
  ViewChild,
  ViewContainerRef,
  AfterViewInit,
  HostListener,
} from "@angular/core";

import { CommonModule } from "@angular/common";
import { ModalRef } from "./modal-ref";
import { ModalConfig } from "./modal.config";

@Component({
  selector: "app-model",
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- BACKDROP -->
    <div
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-[999999]
             transition-opacity duration-200 backdrop-blur-sm"
      [ngClass]="isOpen ? 'opacity-100' : 'opacity-0'"
    >
      <!-- MODAL -->
      <div
        class="bg-white rounded-2xl shadow-xl w-full transform transition-all duration-200 ease-out"
        [ngClass]="[
          sizeClass,
          isOpen ? 'scale-100 opacity-100' : 'scale-90 opacity-0',
        ]"
        (click)="$event.stopPropagation()"
      >
        <!-- HEADER -->
        <div class="p-4 border-b flex justify-between items-center">
          <h2 class="text-lg font-semibold">
            {{ config?.title }}
          </h2>

          <button
            (click)="close()"
            class="text-gray-500 hover:text-black text-xl"
          >
            ✕
          </button>
        </div>

        <!-- BODY -->
        <div class="p-4">
          <ng-container #container></ng-container>
        </div>
      </div>
    </div>
  `,
})
export class ModelComponent implements AfterViewInit {
  @ViewChild("container", { read: ViewContainerRef, static: true })
  viewContainer!: ViewContainerRef;

  config!: ModalConfig<any, any>;
  modalRef!: ModalRef<any>;

  isOpen = false;

  ngAfterViewInit() {
    setTimeout(() => {
      this.isOpen = true;
    });
  }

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
