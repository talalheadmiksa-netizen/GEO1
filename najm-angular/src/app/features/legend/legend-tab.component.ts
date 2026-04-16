import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-legend-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card tab-card">
      <div class="tab-title">Legend</div>
      <div class="legend-grid">
        <div><span class="dot red"></span> Active surveyor / active case</div>
        <div><span class="dot yellow"></span> On break / arrived</div>
        <div><span class="dot blue"></span> Inactive surveyor</div>
        <div><span class="dot green"></span> Closed case / motorcycle active</div>
        <div><span class="dot purple"></span> Rejected / duplicate case</div>
      </div>
    </div>
  `,
  styles: [`.tab-card{padding:16px}.tab-title{font-size:16px;font-weight:800;margin-bottom:12px}.legend-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px}.red{background:#e74c3c}.yellow{background:#f1c40f}.blue{background:#3498db}.green{background:#27ae60}.purple{background:#8e44ad}`]
})
export class LegendTabComponent {}
