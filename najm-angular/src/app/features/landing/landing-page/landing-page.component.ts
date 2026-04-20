import { Component } from '@angular/core';
import { HeroComponent } from "../hero/hero.component";
import { ServicesComponent } from '../services/services.component';
import { InstructionsComponent } from "../instructions/instructions.component";
import { FeaturesComponent } from "../features/features.component";

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [HeroComponent, ServicesComponent, InstructionsComponent, FeaturesComponent],
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.css'
})
export class LandingPageComponent {

}
