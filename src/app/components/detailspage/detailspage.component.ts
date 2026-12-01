import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '../../services/data.service';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { DialogComponent } from '../dialog/dialog.component';

@Component({
  selector: 'app-detailspage',
  standalone: true,
  imports: [CommonModule, MatButtonModule],
  templateUrl: './detailspage.component.html',
  styleUrl: './detailspage.component.css'
})
export class DetailspageComponent implements OnInit {
  readonly dialog = inject(MatDialog);

  item: any;
  place: string = '';
  alldata: any;

  constructor(private route: ActivatedRoute, private dataService: DataService) {
    if (typeof window !== 'undefined') {
      const navigation = window.history.state;
      this.item = navigation?.item;
    }
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
    this.dataService.getData().subscribe(data => {
      this.alldata = Array.isArray(data) ? data : [];
      this.updateSelectedItem();
    });
    this.route.queryParams.subscribe(params => {
      this.place = params['title'] || '';
      this.updateSelectedItem();
    });
  }

  private updateSelectedItem(): void {
    if (!Array.isArray(this.alldata) || !this.alldata.length || !this.place) {
      return;
    }
    this.item = this.alldata.find(
      (trip: any) => trip.package_name?.toLowerCase() === this.place.toLowerCase()
    );
  }

  onButtonClick(item: any) {
    let message = `Hi, I want to book *${item.package_name}*%0ADetails:%0APlace: ${item.place}%0APackage: ${item.days}`;
    const whatsappUrl = `https://wa.me/9490391100?text=${message}`;
    window.open(whatsappUrl, '_blank');
  }

  openDialogwide(event: any) {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
    this.dialog.open(DialogComponent, {
      height: '75vh',
      data: {
        title: event
      }
    });
  }

  openDialog(event: any) {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
    this.dialog.open(DialogComponent, {
      width: '500px',
      data: {
        title: event
      }
    });
  }
}
