import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-legend-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center gap-3 flex-wrap">

      <!-- Surveyors label -->
      <span class="text-[10px] font-bold text-emerald-600 uppercase tracking-wider whitespace-nowrap bg-emerald-50 px-2 py-0.5 rounded-full">Surveyors</span>

      <!-- Car sub-label -->
      <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Car</span>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/car/active.svg" class="w-3.5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Active</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/car/break.svg" class="w-3.5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">On Break</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/car/inactive.svg" class="w-3.5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Inactive</span>
      </div>

      <div class="w-px h-4 bg-gray-200 shrink-0"></div>

      <!-- Motorcycle sub-label -->
      <span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Motorcycle</span>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/motor/active.svg" class="w-3.5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Active</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/motor/break.svg" class="w-3.5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">On Break</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/motor/inactive.svg" class="w-3.5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Inactive</span>
      </div>

      <div class="w-px h-4 bg-gray-200 shrink-0"></div>

      <!-- Cases label -->
      <span class="text-[10px] font-bold text-blue-600 uppercase tracking-wider whitespace-nowrap bg-blue-50 px-2 py-0.5 rounded-full">Cases</span>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/case/normal.svg" class="w-5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Normal</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/case/rms.svg" class="w-5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">RMS</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/case/assigned.svg" class="w-5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Assigned</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/case/arrived.svg" class="w-5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Arrived</span>
      </div>
      <div class="flex items-center gap-1">
        <img src="assets/map-icons/case/rejected.svg" class="w-5 h-auto shrink-0" alt="">
        <span class="text-xs text-gray-500 whitespace-nowrap">Rejected</span>
      </div>

    </div>
  `,
  styles: []
})
export class LegendTabComponent {}
