import { Component } from '@angular/core';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { LandingPageComponent } from '../../features/landing/components/landing-page/landing-page.component';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [HeaderComponent , LandingPageComponent , FooterComponent],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.css'
})
export class PublicLayoutComponent {

}
