import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Observable, of } from 'rxjs';

const ASSET_DATA_VERSION = '20261201';

@Injectable({
  providedIn: 'root',
})
export class DataService {
  private readonly isBrowser: boolean;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  getData(): Observable<any> {
    if (!this.isBrowser) {
      return of([]);
    }
    return this.http.get<any>(`assets/tripData.json?v=${ASSET_DATA_VERSION}`);
  }

  getbanners(): Observable<any> {
    if (!this.isBrowser) {
      return of([]);
    }
    return this.http.get<any>(`assets/banners.json?v=${ASSET_DATA_VERSION}`);
  }

  sendMail(data: any): Observable<any> {
    return this.http.post<any>(
      'https://tourandtravels-bkd.onrender.com/send-email',
      data
    );
  }
}
