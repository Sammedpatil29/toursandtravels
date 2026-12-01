import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AnalyticsService } from './analytics.service';

@Component({ standalone: true, template: '' })
class DummyRouteComponent {}

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let router: Router;
  let originalGtag: typeof window.gtag;

  beforeEach(() => {
    originalGtag = window.gtag;
    window.gtag = jasmine.createSpy('gtag');

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'home', component: DummyRouteComponent },
          { path: 'aboutus', component: DummyRouteComponent },
        ]),
      ],
    });
    service = TestBed.inject(AnalyticsService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    service.ngOnDestroy();
    window.gtag = originalGtag;
  });

  it('should track SPA route page_view events for visitors and unique visitors', fakeAsync(() => {
    service.init();
    router.navigateByUrl('/home');
    tick(10);

    expect(window.gtag).toHaveBeenCalledWith(
      'event',
      'page_view',
      jasmine.objectContaining({
        page_path: '/home',
      })
    );

    (window.gtag as jasmine.Spy).calls.reset();
    router.navigateByUrl('/aboutus');
    tick(10);

    expect(window.gtag).toHaveBeenCalledWith(
      'event',
      'page_view',
      jasmine.objectContaining({
        page_path: '/aboutus',
      })
    );

    // Flush debounced transfer timer cleanly before exiting fakeAsync zone
    tick(3500);
  }));

  it('should emit server_data_transfer with same-origin transfer bytes on pagehide', fakeAsync(() => {
    const getEntriesSpy = spyOn(performance, 'getEntriesByType').and.callFake((type: string) => {
      if (type === 'navigation') {
        return [{ transferSize: 4096, encodedBodySize: 2048 }] as unknown as PerformanceEntryList;
      }
      return [];
    });

    service.init();
    router.navigateByUrl('/home');
    tick(10);

    window.dispatchEvent(new Event('pagehide'));
    tick(10);

    expect(getEntriesSpy).toHaveBeenCalled();
    expect(window.gtag).toHaveBeenCalledWith(
      'event',
      'server_data_transfer',
      jasmine.objectContaining({
        page_path: '/home',
        transfer_bytes: jasmine.any(Number),
        transfer_kb: jasmine.any(Number),
        transport_type: 'beacon',
      })
    );
    expect(service.getSessionTransferStats().totalTransferBytes).toBeGreaterThanOrEqual(4096);
  }));

  it('should filter out third-party URLs and accumulate only same-origin resources', fakeAsync(() => {
    spyOn(performance, 'getEntriesByType').and.callFake((type: string) => {
      if (type === 'navigation') {
        return [] as unknown as PerformanceEntryList;
      }
      return [
        { name: `${window.location.origin}/assets/img/hero.jpg`, transferSize: 10240, encodedBodySize: 10240 },
        { name: 'https://cdn.example.com/external.js', transferSize: 50000, encodedBodySize: 50000 },
      ] as unknown as PerformanceEntryList;
    });

    // Simulate fallback when PerformanceObserver is unavailable
    const originalPO = window.PerformanceObserver;
    (window as unknown as { PerformanceObserver?: typeof PerformanceObserver }).PerformanceObserver = undefined;
    try {
      service.init();
      router.navigateByUrl('/home');
      tick(3600);

      expect(service.getSessionTransferStats().totalTransferBytes).toBe(10240);
      expect(window.gtag).toHaveBeenCalledWith(
        'event',
        'server_data_transfer',
        jasmine.objectContaining({
          page_path: '/home',
          transfer_bytes: 10240,
          transfer_kb: 10,
          resource_count: 1,
        })
      );
    } finally {
      (window as unknown as { PerformanceObserver?: typeof PerformanceObserver }).PerformanceObserver = originalPO;
    }
  }));
});
