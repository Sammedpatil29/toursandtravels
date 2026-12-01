import { Routes } from '@angular/router';
import { LayoutComponent } from './components/layout/layout.component';
import { HomeComponent } from './components/home/home.component';
import { LocationinfoComponent } from './components/locationinfo/locationinfo.component';
import { PackagelistComponent } from './components/packagelist/packagelist.component';
import { NotfoundComponent } from './components/notfound/notfound.component';
import { AboutusComponent } from './components/aboutus/aboutus.component';
import { DetailspageComponent } from './components/detailspage/detailspage.component';
import { ContactComponent } from './components/contact/contact.component';
import { SearchComponent } from './components/search/search.component';

export const routes: Routes = [
    {path:'', component: LayoutComponent, children: [
        {path: '', component:HomeComponent},
        {path: 'home', component:HomeComponent},
        {path: 'location', component: LocationinfoComponent},
        {path: 'packagelist', component: PackagelistComponent},
        {path: 'aboutus', component: AboutusComponent},
        {path: 'tripDetails', component: DetailspageComponent},
        {path: 'contact', component: ContactComponent},
        {path: 'search', component: SearchComponent},
        {path: '**', component: NotfoundComponent},
    ]},

];

