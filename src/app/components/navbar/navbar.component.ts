import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent implements OnInit, OnDestroy {
  @Input() International: any[] = [];  // Array of international trips
  @Input() Domestic: any[] = [];
  @Input() Temple: any[] = [];
  activeMenu: string = 'Home';
  private routerSub?: Subscription;

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.syncActiveMenu(this.router.url);
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.syncActiveMenu(event.urlAfterRedirects);
      });
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  private syncActiveMenu(url: string): void {
    if (url.startsWith('/aboutus')) {
      this.activeMenu = 'AboutUs';
    } else if (url.startsWith('/contact')) {
      this.activeMenu = 'all';
    } else if (url.startsWith('/packagelist')) {
      const match = url.match(/[?&]category=([^&]+)/i);
      if (match) {
        this.activeMenu = decodeURIComponent(match[1]);
      }
    } else if (url.startsWith('/search')) {
      this.activeMenu = 'search';
    } else if (url === '/' || url.startsWith('/home')) {
      this.activeMenu = 'Home';
    }
  }

navigate(event:any) {
  this.activeMenu = event;
  if(event == 'AboutUs'){
    this.router.navigate(['/aboutus'])
  } else if(event == 'Home') {
    this.router.navigate(['/home'])
  }
   else if(event == 'hyderabad') {
    this.router.navigate(['/contact'], {queryParams:{branch: event}})
  }
   else if(event == 'proddatur') {
    this.router.navigate(['/contact'], {queryParams:{branch: event}})
  }
   else if(event == 'srikakulam') {
    this.router.navigate(['/contact'], {queryParams:{branch: event}})
  }
   else if(event == 'all') {
    this.router.navigate(['/contact'], {queryParams:{branch: event}})
  }
   else if(event == 'search') {
    this.router.navigate(['/search'])
  }
}

openAllPackages(category:any) {
  this.activeMenu = category;
  if (typeof window !== 'undefined') {
    window.scrollTo(0, 0);
  }

  let data: any[] = [];
  if (category === 'International') {
    data = this.International;
  } else if (category === 'Domestic') {
    data = this.Domestic;
  } else if (category === 'Temple') {
    data = this.Temple;
  }

  this.router.navigate(['/packagelist'], {
    queryParams: { category },
    state: { item: data, title: category }
  });
}
}
