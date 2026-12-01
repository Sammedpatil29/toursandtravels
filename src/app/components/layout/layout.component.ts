import { Component, OnInit } from '@angular/core';
import { NavbarComponent } from "../navbar/navbar.component";
import { FooterComponent } from "../footer/footer.component";
import { RouterOutlet } from '@angular/router';
import { DataService } from '../../services/data.service';
import { Title, Meta} from '@angular/platform-browser';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [NavbarComponent, FooterComponent, RouterOutlet],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent implements OnInit {

  constructor(private dataService: DataService, private titleService: Title, private metaService: Meta) { }

  ngOnInit() {
    this.getTripData()
    this.titleService.setTitle('Tour Packages – Sri Mahaadev Tours and Travels');
    this.metaService.updateTag({ name: 'description', content: 'Explore the best domestic and international tour packages with Sri Mahaadev Tours and Travels.' });
    this.metaService.updateTag({ name: 'keywords', content: 'Proddatur, international tour packages, family vacations, honeymoon tours, proddatur, srikakulam, tours and travels in proddatur' });
  }
  onclick(){
    let message = "Hi, I need details about your trip plans!!";
    const whatsappUrl=`https://wa.me/9490391100?text=${message}`
    window.open(whatsappUrl, '_blank');
  }

  tripPackages: any;
  internationalPackages: any;
  domesticPackages: any;
  templePackages: any;

  getTripData() {
    this.dataService.getData().subscribe((data) => {
      this.tripPackages = data;
      this.internationalPackages = this.tripPackages.filter((item: { category: string[] }) => item.category.includes('International'));
      this.domesticPackages = this.tripPackages.filter((item: { category: string[] }) => item.category.includes('Domestic'));
      this.templePackages = this.tripPackages.filter((item: { category: string[] }) => item.category.includes('Temple'));
    });
  }
}
