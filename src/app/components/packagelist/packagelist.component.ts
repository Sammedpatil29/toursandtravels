import { isPlatformBrowser, CommonModule } from '@angular/common';
import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest, Subscription } from 'rxjs';
import { DataService } from '../../services/data.service';

const STORAGE_KEY = 'selectedPackageCategory';

@Component({
  selector: 'app-packagelist',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './packagelist.component.html',
  styleUrl: './packagelist.component.css',
})
export class PackagelistComponent implements OnInit, OnDestroy {
  items: any[] = [];
  title: string = '';
  private allPackages: any[] = [];
  private readonly isBrowser: boolean;
  private sub = new Subscription();

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private dataService: DataService,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    if (this.isBrowser) {
      const navigation = window.history.state;
      if (navigation?.item?.length) {
        this.items = navigation.item;
      }
      if (navigation?.title) {
        this.title = navigation.title;
      }
    }
  }

  ngOnInit(): void {
    if (this.isBrowser) {
      window.scrollTo(0, 0);
    }

    this.sub.add(
      combineLatest([this.route.queryParams, this.dataService.getData()]).subscribe(
        ([params, data]) => {
          this.allPackages = Array.isArray(data) ? data : [];
          const category = this.resolveCategory(params['category']);
          this.applyCategoryFilter(category);
        }
      )
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  private resolveCategory(paramCategory?: string): string {
    if (paramCategory) {
      this.saveCategory(paramCategory);
      return paramCategory;
    }

    if (this.isBrowser) {
      const stateTitle = window.history.state?.title;
      if (stateTitle) {
        this.saveCategory(stateTitle);
        return stateTitle;
      }

      try {
        const stored = sessionStorage.getItem(STORAGE_KEY);
        if (stored) {
          return stored;
        }
      } catch {
        // Ignore storage restrictions
      }
    }

    return this.title || 'All';
  }

  private saveCategory(category: string): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, category);
    } catch {
      // Ignore storage restrictions
    }
  }

  private applyCategoryFilter(category: string): void {
    this.title = category;

    if (!this.allPackages.length) {
      return;
    }

    const normalized = category.toLowerCase();
    if (normalized === 'all') {
      this.items = this.allPackages;
      return;
    }

    const targetCategory = normalized === 'special' ? 'temple' : normalized;
    this.items = this.allPackages.filter(
      (item: { category?: string[] }) =>
        Array.isArray(item.category) &&
        item.category.some((c) => c.toLowerCase() === targetCategory)
    );
  }

  openDetails(item: any) {
    this.router.navigate(['/tripDetails'], {
      queryParams: { title: item.package_name },
    });
  }

  onButtonClick(item: any) {
    let message = `Hi, I want to book *${item.package_name}*%0ADetails:%0APlace: ${item.place}%0APackage: ${item.days}`;
    const whatsappUrl = `https://wa.me/9490391100?text=${message}`;
    window.open(whatsappUrl, '_blank');
  }
}
