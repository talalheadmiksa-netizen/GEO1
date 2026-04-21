import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-legend-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col" style="height: 420px">
      <div class="px-5 pt-5 shrink-0">
        <h3 class="text-sm font-bold text-gray-800 mb-1">Legend</h3>
      </div>
      <div class="flex-1 overflow-y-auto px-5 pb-5 min-h-0">

      <!-- Car Surveyors -->
      <p class="text-xs font-bold text-gray-400 uppercase tracking-wider py-2 border-b border-gray-100">Car Surveyor</p>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/car/active.svg" class="w-7 h-auto shrink-0" alt="Car Active">
        <span class="text-xs text-gray-600">Active</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/car/break.svg" class="w-7 h-auto shrink-0" alt="Car On Break">
        <span class="text-xs text-gray-600">On Break</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/car/inactive.svg" class="w-7 h-auto shrink-0" alt="Car Inactive">
        <span class="text-xs text-gray-600">Inactive</span>
      </div>

      <!-- Motorcycle Surveyors -->
      <p class="text-xs font-bold text-gray-400 uppercase tracking-wider py-2 border-b border-gray-100 mt-1">Motorcycle Surveyor</p>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/motor/active.svg" class="w-7 h-auto shrink-0" alt="Motor Active">
        <span class="text-xs text-gray-600">Active</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/motor/break.svg" class="w-7 h-auto shrink-0" alt="Motor On Break">
        <span class="text-xs text-gray-600">On Break</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/motor/inactive.svg" class="w-7 h-auto shrink-0" alt="Motor Inactive">
        <span class="text-xs text-gray-600">Inactive</span>
      </div>

      <!-- Cases -->
      <p class="text-xs font-bold text-gray-400 uppercase tracking-wider py-2 border-b border-gray-100 mt-1">Cases</p>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/case/normal.svg" class="w-7 h-auto shrink-0" alt="Normal Case">
        <span class="text-xs text-gray-600">Normal</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/case/rms.svg" class="w-7 h-auto shrink-0" alt="RMS Case">
        <span class="text-xs text-gray-600">RMS</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/case/assigned.svg" class="w-7 h-auto shrink-0" alt="Assigned Case">
        <span class="text-xs text-gray-600">Assigned</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/case/arrived.svg" class="w-7 h-auto shrink-0" alt="Arrived Case">
        <span class="text-xs text-gray-600">Arrived</span>
      </div>
      <div class="flex items-center gap-3 py-2.5 border-b border-gray-100">
        <img src="assets/map-icons/case/rejected.svg" class="w-7 h-auto shrink-0" alt="Rejected Case">
        <span class="text-xs text-gray-600">Rejected</span>
      </div>

      </div><!-- end scroll wrapper -->
    </div>
  `,
  styles: []
})
export class LegendTabComponent {}
