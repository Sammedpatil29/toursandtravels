import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, OnDestroy, PLATFORM_ID } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export interface ServerTransferStats {
  totalTransferBytes: number;
  totalEncodedBytes: number;
  downloadedRequests: number;
  cachedRequests: number;
}

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService implements OnDestroy {
  private readonly isBrowser: boolean;
  private initialized = false;
  private routerSub?: Subscription;
  private resourceObserver?: PerformanceObserver;
  private flushTimer?: ReturnType<typeof setTimeout>;
  private initialFallbackTimer?: ReturnType<typeof setTimeout>;

  private currentPath = '/';
  private hasSentPageView = false;
  private navigationRecorded = false;
  private processedResourceCount = 0;

  private pendingTransferBytes = 0;
  private pendingEncodedBytes = 0;
  private pendingDownloadedCount = 0;
  private pendingCachedCount = 0;

  private stats: ServerTransferStats = {
    totalTransferBytes: 0,
    totalEncodedBytes: 0,
    downloadedRequests: 0,
    cachedRequests: 0,
  };

  private readonly onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      this.flushTransferMetrics(true);
    }
  };

  private readonly onPageHide = () => {
    this.flushTransferMetrics(true);
  };

  constructor(
    @Inject(PLATFORM_ID) platformId: object,
    private router: Router,
    private titleService: Title
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  /** Initializes GA4 page_view tracking (visitors & unique visitors) and server download size measurement. */
  init(): void {
    if (!this.isBrowser || this.initialized) {
      return;
    }
    this.initialized = true;
    this.currentPath = window.location.pathname + window.location.search;

    this.initTransferObserver();

    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        if (this.initialFallbackTimer) {
          clearTimeout(this.initialFallbackTimer);
          this.initialFallbackTimer = undefined;
        }
        if (this.hasSentPageView && event.urlAfterRedirects !== this.currentPath) {
          this.flushTransferMetrics(false);
        }
        this.currentPath = event.urlAfterRedirects;
        this.trackPageView(this.currentPath);
        this.scheduleTransferFlush();
      });

    // Fallback if initial NavigationEnd finished before subscription attached
    this.initialFallbackTimer = setTimeout(() => {
      if (!this.hasSentPageView && this.router.navigated) {
        this.currentPath = this.router.url;
        this.trackPageView(this.currentPath);
        this.scheduleTransferFlush();
      }
    }, 500);

    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('pagehide', this.onPageHide);
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
    this.resourceObserver?.disconnect();
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
    }
    if (this.initialFallbackTimer) {
      clearTimeout(this.initialFallbackTimer);
    }
    if (this.isBrowser) {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
      window.removeEventListener('pagehide', this.onPageHide);
    }
  }

  getSessionTransferStats(): ServerTransferStats {
    return { ...this.stats };
  }

  private trackPageView(path: string): void {
    this.hasSentPageView = true;
    // Allow component ngOnInit title updates to settle before reading document title
    setTimeout(() => {
      this.sendGtagEvent('page_view', {
        page_path: path,
        page_location: window.location.href,
        page_title: this.titleService.getTitle() || document.title,
      });
    }, 0);
  }

  private initTransferObserver(): void {
    if (typeof performance === 'undefined') {
      return;
    }

    this.collectNavigationTiming();

    if (typeof PerformanceObserver !== 'undefined') {
      try {
        this.resourceObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            this.recordResourceEntry(entry as PerformanceResourceTiming);
          }
        });
        this.resourceObserver.observe({ type: 'resource', buffered: true });
        return;
      } catch {
        // Fall through to polling performance.getEntriesByType('resource') when buffered resource observer is unsupported
      }
    }

    this.collectUnprocessedResources();
  }

  private collectNavigationTiming(): void {
    if (this.navigationRecorded || typeof performance === 'undefined' || !performance.getEntriesByType) {
      return;
    }
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (!navEntries.length) {
      return;
    }
    this.navigationRecorded = true;
    this.recordTimingValues(navEntries[0].transferSize || 0, navEntries[0].encodedBodySize || 0);
  }

  private collectUnprocessedResources(): void {
    if (typeof performance === 'undefined' || !performance.getEntriesByType) {
      return;
    }
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    for (let i = this.processedResourceCount; i < entries.length; i++) {
      this.recordResourceEntry(entries[i]);
    }
    this.processedResourceCount = entries.length;
  }

  private recordResourceEntry(entry: PerformanceResourceTiming): void {
    if (!this.isServerAsset(entry.name)) {
      return;
    }
    this.recordTimingValues(entry.transferSize || 0, entry.encodedBodySize || 0);
  }

  private recordTimingValues(transferSize: number, encodedBodySize: number): void {
    if (transferSize > 0) {
      this.pendingTransferBytes += transferSize;
      this.pendingDownloadedCount += 1;
      this.stats.totalTransferBytes += transferSize;
      this.stats.downloadedRequests += 1;
    } else if (encodedBodySize > 0) {
      this.pendingCachedCount += 1;
      this.stats.cachedRequests += 1;
    }

    if (encodedBodySize > 0) {
      this.pendingEncodedBytes += encodedBodySize;
      this.stats.totalEncodedBytes += encodedBodySize;
    }
  }

  private isServerAsset(resourceUrl: string): boolean {
    if (!resourceUrl || resourceUrl.startsWith('data:') || resourceUrl.startsWith('blob:')) {
      return false;
    }
    try {
      const parsed = new URL(resourceUrl, window.location.origin);
      return parsed.origin === window.location.origin;
    } catch {
      return false;
    }
  }

  private scheduleTransferFlush(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
    }
    this.flushTimer = setTimeout(() => {
      this.flushTransferMetrics(false);
    }, 3500);
  }

  private flushTransferMetrics(useBeacon: boolean): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }

    if (!this.resourceObserver) {
      this.collectUnprocessedResources();
    }

    if (this.pendingTransferBytes === 0 && this.pendingEncodedBytes === 0) {
      return;
    }

    const params: Record<string, string | number> = {
      page_path: this.currentPath,
      transfer_bytes: Math.round(this.pendingTransferBytes),
      transfer_kb: Number((this.pendingTransferBytes / 1024).toFixed(2)),
      encoded_kb: Number((this.pendingEncodedBytes / 1024).toFixed(2)),
      resource_count: this.pendingDownloadedCount,
      cached_count: this.pendingCachedCount,
    };

    if (useBeacon) {
      params['transport_type'] = 'beacon';
    }

    this.pendingTransferBytes = 0;
    this.pendingEncodedBytes = 0;
    this.pendingDownloadedCount = 0;
    this.pendingCachedCount = 0;

    this.sendGtagEvent('server_data_transfer', params);
  }

  private sendGtagEvent(eventName: string, params: Record<string, unknown>): void {
    if (!this.isBrowser || typeof window.gtag !== 'function') {
      return;
    }
    window.gtag('event', eventName, params);
  }
}
