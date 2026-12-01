import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';

import { DataService } from '../../services/data.service';
import { PackagelistComponent } from './packagelist.component';

const MOCK_TRIPS = [
  {
    package_name: 'Kailash-Manasarovar Yatra',
    place: 'Kailash',
    category: ['International'],
    days: '14 Days',
    package_description: 'Kailash trip',
    places_visiting: ['Kathmandu'],
    media: ['assets/img/package_kailash.jpg'],
  },
  {
    package_name: 'Karnataka Special Package',
    place: 'Karnataka',
    category: ['Domestic', 'Special'],
    days: '9 Days',
    package_description: 'Karnataka trip',
    places_visiting: ['Mysore'],
    media: ['assets/img/package_karnataka.jpg'],
  },
  {
    package_name: 'Amarnath Yatra Special Package',
    place: 'Amarnath',
    category: ['Domestic', 'Temple', 'Special'],
    days: '14 Days',
    package_description: 'Amarnath trip',
    places_visiting: ['Pahalgam'],
    media: ['assets/img/package_amarnath.jpg'],
  },
];

describe('PackagelistComponent', () => {
  let component: PackagelistComponent;
  let fixture: ComponentFixture<PackagelistComponent>;
  let queryParams$: BehaviorSubject<Record<string, string>>;

  beforeEach(async () => {
    sessionStorage.clear();
    queryParams$ = new BehaviorSubject<Record<string, string>>({ category: 'Domestic' });

    await TestBed.configureTestingModule({
      imports: [PackagelistComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParams: queryParams$.asObservable() } },
        { provide: DataService, useValue: { getData: () => of(MOCK_TRIPS) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PackagelistComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load filtered Domestic packages when refreshed with ?category=Domestic and no history.state', () => {
    expect(component.title).toBe('Domestic');
    expect(component.items.length).toBe(2);
    expect(component.items[0].media[0]).toBe('assets/img/package_karnataka.jpg');
  });

  it('should switch cleanly to International and include Kailash image', () => {
    queryParams$.next({ category: 'International' });
    fixture.detectChanges();

    expect(component.title).toBe('International');
    expect(component.items.length).toBe(1);
    expect(component.items[0].media[0]).toBe('assets/img/package_kailash.jpg');
  });

  it('should restore saved category from sessionStorage on bare /packagelist reload', () => {
    queryParams$.next({ category: 'International' });
    fixture.detectChanges();

    queryParams$.next({});
    const freshFixture = TestBed.createComponent(PackagelistComponent);
    freshFixture.detectChanges();

    expect(freshFixture.componentInstance.title).toBe('International');
    expect(freshFixture.componentInstance.items.length).toBe(1);
  });
});
