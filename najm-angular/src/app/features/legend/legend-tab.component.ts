import { Component, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-legend-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative font-sans">

      <!-- Toggle button -->
      <button (click)="toggle()"
        class="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl
               px-4 py-2 text-base font-bold text-[#33835C] shadow-md
               hover:bg-gray-50 transition-colors duration-150 select-none cursor-pointer">
        Legends
        <svg class="w-4 h-4 text-green-600 transition-transform duration-200"
             [class.rotate-180]="open()"
             viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      <!-- Dropdown panel -->
      <div class="absolute top-full right-0 mt-2 z-50 bg-white rounded-2xl
                  shadow-[0_8px_32px_rgba(0,0,0,0.14),0_2px_8px_rgba(0,0,0,0.08)]
                  p-4 flex gap-0 min-w-[380px]
                  transition-all duration-200 ease-out origin-top-right"
           [class.opacity-0]="!open()"
           [class.scale-95]="!open()"
           [class.pointer-events-none]="!open()"
           [class.opacity-100]="open()"
           [class.scale-100]="open()">

          <!-- Surveyors column -->
          <div class="flex-1 min-w-0">
            <p class="text-[15px] font-bold text-green-600 mb-2.5">Surveyors</p>

            <p class="text-sm font-bold uppercase tracking-wider text-gray-600 mb-1.5">Car</p>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/car/active.svg" class="w-5 h-auto shrink-0" alt="">
              <span>Active</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/car/break.svg" class="w-5 h-auto shrink-0" alt="">
              <span>On Break</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/car/inactive.svg" class="w-5 h-auto shrink-0" alt="">
              <span>Offline</span>
            </div>

            <p class="text-sm font-bold uppercase tracking-wider text-gray-600 mb-1.5 mt-3">Motorcycle</p>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/motor/active.svg" class="w-5 h-auto shrink-0" alt="">
              <span>Active</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/motor/break.svg" class="w-5 h-auto shrink-0" alt="">
              <span>On Break</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/motor/inactive.svg" class="w-5 h-auto shrink-0" alt="">
              <span>Offline</span>
            </div>
          </div>

          <!-- Column divider -->
          <div class="w-px bg-gray-200 mx-4 shrink-0"></div>

          <!-- Cases column -->
          <div class="flex-1 min-w-0">
            <p class="text-[15px] font-extrabold text-blue-600 mb-2.5">Cases</p>

            <p class="text-sm font-bold uppercase tracking-wider text-gray-600 mb-1.5">Normal</p>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/normal/Registered.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Registered</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/normal/assigned.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Assigned</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/normal/arraived.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Arrived</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/normal/closed.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Closed</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/normal/duplicated.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Duplicated</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/normal/rejected.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Rejected</span>
            </div>

            <p class="text-sm font-bold uppercase tracking-wider text-gray-600 mb-1.5 mt-3">RMS</p>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/rms/registered.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Registered</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/rms/assigned.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Assigned</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/rms/arraived.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Arrived</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/rms/closed.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Closed</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/rms/duplicated.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Duplicated</span>
            </div>
            <div class="h-px bg-gray-100"></div>
            <div class="flex items-center gap-2.5 py-1.5 text-[13px] font-medium text-gray-900">
              <img src="assets/map-icons/case/rms/rejected.svg" class="w-7 h-auto shrink-0" alt="">
              <span>Rejected</span>
            </div>
          </div>

      </div>
    </div>
  `,
  styles: []
})
export class LegendTabComponent {
  open = signal(false);

  toggle(): void {
    this.open.update(v => !v);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!(event.target as HTMLElement).closest('app-legend-tab')) {
      this.open.set(false);
    }
  }
}
