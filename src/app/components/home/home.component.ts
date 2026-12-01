import { ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DataService } from '../../services/data.service';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import Swiper from 'swiper';
import { Autoplay, EffectFade, Navigation } from 'swiper/modules';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  @ViewChild('bannerSlider') bannerSlider?: ElementRef<HTMLElement>;
  @ViewChild('prevBtn') prevBtn?: ElementRef<HTMLElement>;
  @ViewChild('nextBtn') nextBtn?: ElementRef<HTMLElement>;

  banners: any[] = [];
  tripPackages: any;
  internationalPackages: any;
  domesticPackages: any;
  internationalPackagesForHome: any;
  domesticPackagesForHome: any;
  private swiperInstance?: Swiper;

  constructor(
    private dataService: DataService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.getTripData();
    this.getBanners();
  }

  ngOnDestroy(): void {
    this.swiperInstance?.destroy(true, true);
    this.swiperInstance = undefined;
  }

  private initBannerSwiper(): void {
    if (typeof document === 'undefined' || this.banners.length === 0) {
      return;
    }
    const sliderEl = this.bannerSlider?.nativeElement ?? document.querySelector('.home1-banner-slider');
    const prevEl = this.prevBtn?.nativeElement ?? document.querySelector('.home1-banner-prev');
    const nextEl = this.nextBtn?.nativeElement ?? document.querySelector('.home1-banner-next');
    if (!sliderEl) {
      return;
    }
    this.swiperInstance?.destroy(true, true);
    this.swiperInstance = new Swiper(sliderEl as HTMLElement, {
      modules: [Autoplay, EffectFade, Navigation],
      slidesPerView: 1,
      speed: 600,
      effect: 'fade',
      fadeEffect: {
        crossFade: true,
      },
      autoplay: {
        delay: 3000,
        disableOnInteraction: false,
      },
      navigation: {
        nextEl: nextEl as HTMLElement,
        prevEl: prevEl as HTMLElement,
      },
      rewind: this.banners.length > 1,
    });
  }

  bookTrip(banner: any) {
    this.router.navigate(['/tripDetails'], { queryParams: { title: banner } });
  }

  getTripData() {
    this.dataService.getData().subscribe((data) => {
      this.tripPackages = data;
      this.internationalPackages = this.tripPackages.filter((item: { category: string[] }) => item.category.includes('International'));
      this.domesticPackages = this.tripPackages.filter((item: { category: string[] }) => item.category.includes('Domestic'));
      this.internationalPackagesForHome = this.internationalPackages.slice(0, 3);
      this.domesticPackagesForHome = this.domesticPackages.slice(0, 3);
    });
  }

  openDetails(item: any) {
    this.router.navigate(['/tripDetails'], { queryParams: { title: item.package_name } });
  }

  getBanners() {
    this.dataService.getbanners().subscribe((data) => {
      this.banners = data;
      this.cdr.detectChanges();
      this.initBannerSwiper();
    });
  }

  openAllPackages(category: any) {
    if (category == 'International') {
      this.router.navigate(['/packagelist'], {
        queryParams: { category },
        state: { item: this.internationalPackages, title: category }
      });
    } else if (category == 'Domestic') {
      this.router.navigate(['/packagelist'], {
        queryParams: { category },
        state: { item: this.domesticPackages, title: category }
      });
    }
  }

  onButtonClick(item: any) {
    let message = `Hi, I want to book *${item.package_name}*%0ADetails:%0APlace: ${item.place}%0APackage: ${item.days}`;
    const whatsappUrl = `https://wa.me/9490391100?text=${message}`;
    window.open(whatsappUrl, '_blank');
  }
}
