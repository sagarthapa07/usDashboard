// import { Routes } from '@angular/router';
// import { authGuard, authChildGuard } from './core/auth-guard-guard';
// import { Dashboard } from './features/dashboard/dashboard';
// import { LeatestGrant } from './features/leatest-grant/leatest-grant';
// import { UpcomingDeadline } from './features/upcoming-deadlines/upcoming-deadlines';
// import { DeadlineFreeGrant } from './features/deadline-free-grants/deadline-free-grants';
// import { DeadlineCalendar } from './features/deadline-calendar/deadline-calendar';
// import { GrantsForORG } from './features/grants-for-org/grants-for-org';
// import { GrantsForBUSI } from './features/grants-for-busi/grants-for-busi';
// import { GrantsForINDI } from './features/grants-for-indi/grants-for-indi';
// import { GrantDetails } from './features/grant-details/grant-details';
// import { AdvanceSearch } from './features/advance-search/advance-search';
// import { MyGrant } from './features/my-grant/my-grant';
// import { MyFavorites } from './features/my-favorites/my-favorites';
// import { MyArchives } from './features/my-archives/my-archives';
// import { SavedSearch } from './features/saved-search/saved-search';
// import { DownloadList } from './features/download-list/download-list';
// import { MyInvoices } from './features/my-invoices/my-invoices';
// import { DonorSearch } from './features/donor-search/donor-search';
import { DonorAwards } from './features/donor-awards/donor-awards';
// import { FundingAlert } from './features/funding-alert/funding-alert';
// import { AlertGrants } from './features/alert-grants/alert-grants';
// import { UpdateProfile } from './features/update-profile/update-profile';
// import { UpdatePayment } from './features/update-payment/update-payment';
// import { ChangePassword } from './features/change-password/change-password';
// import { SampleProposals } from './features/sample-proposal/sample-proposal';
// import { Ebooks } from './features/e-books/e-books';
// import { TrainingVideos } from './features/training-videos/training-videos';
// import { Articles } from './features/articles/articles';
// import { ArticleDetail } from './features/article-detail/article-detail';
// import { Webinars } from './features/webinars/webinars';
// import { WebinarDetail } from './features/webinar-detail/webinar-detail';
// import { Courses } from './features/courses/courses';
// import { CourseDetail } from './features/course-detail/course-detail';
// import { SampleProposalDetails } from './features/sample-proposal-details/sample-proposal-details';
// import { EbookDetail } from './features/ebook-details/ebook-details';
// import { Login } from './features/login/login';
// import { Header } from './shared/header/header';
// import { MyInvoiceDetails } from './features/my-invoice-details/my-invoice-details';
// import { GrantByState } from './features/grant-by-state/grant-by-state';
// import { GrantInsularArea } from './features/grant-insular-area/grant-insular-area';
// import { GrantMap } from './features/grant-map/grant-map';
// import { FullSiteSearch } from './features/full-site-search/full-site-search';
// import { Home } from './features/home/home';
// import { Pricing } from './features/pricing/pricing';
// import { PremiumFeatures } from './features/premium-features/premium-features';

// export const routes: Routes = [
//   { path: 'login', component: Login },
//   // Public pages (login ke bahar)
//   { path: '', component: Home, pathMatch: 'full' },
//   { path: 'premium-features', component: PremiumFeatures },
//   { path: 'pricing', component: Pricing },
//   {
//     path: '',
//     component: Header, // isme <router-outlet /> hona chahiye
//     canActivate: [authGuard],
//     canActivateChild: [authChildGuard],
//     children: [
//       { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
//       { path: 'dashboard', component: Dashboard },
//       { path: 'latest', component: LeatestGrant },
//       { path: 'grants/upcoming-deadline', component: UpcomingDeadline },
//       { path: 'grants/deadline-free', component: DeadlineFreeGrant },
//       { path: 'grants/deadline-calendar', component: DeadlineCalendar },
//       { path: 'grants-org', component: GrantsForORG },
//       { path: 'grants-biz', component: GrantsForBUSI },
//       { path: 'grants-ind', component: GrantsForINDI },
//       { path: 'grant/:id', component: GrantDetails },
//       { path: 'advanced-search', component: AdvanceSearch },
//       { path: 'my-grants', component: MyGrant },
//       { path: 'my-favorites', component: MyFavorites },
//       { path: 'my-archives', component: MyArchives },
//       { path: 'saved-searches', component: SavedSearch },
//       { path: 'download-list', component: DownloadList },
//       { path: 'my-invoices', component: MyInvoices },
//       { path: 'donor-search', component: DonorSearch },
//       { path: 'funding-alerts', component: FundingAlert },
//       { path: 'alert-grants', component: AlertGrants },
//       { path: 'update-profile', component: UpdateProfile },
//       { path: 'update-payment', component: UpdatePayment },
//       { path: 'change-password', component: ChangePassword },
//       { path: 'sample-proposals', component: SampleProposals },
//       { path: 'sample-proposal/:id', component: SampleProposalDetails },
//       { path: 'ebooks', component: Ebooks },
//       { path: 'ebook/:id', component: EbookDetail },
//       { path: 'training-videos', component: TrainingVideos },
//       { path: 'articles', component: Articles },
//       { path: 'article/:id', component: ArticleDetail },
//       { path: 'webinars', component: Webinars },
//       { path: 'webinar/:id', component: WebinarDetail },
//       { path: 'courses', component: Courses },
//       { path: 'course/:id', component: CourseDetail },
//       { path: 'invoice/:id', component: MyInvoiceDetails },
//       { path: 'grants/states-counties', component: GrantByState },
//       { path: 'grants/insular-areas', component: GrantInsularArea },
//       { path: 'grants/map', component: GrantMap },
//       { path: 'search', component: FullSiteSearch },
//     ],
//   },
//   { path: '**', redirectTo: '' },
// ];



import { Routes } from '@angular/router';
import { authGuard, authChildGuard, activeMemberGuard } from './core/auth-guard-guard';
import { Header } from './shared/header/header';
import { Dashboard } from './features/dashboard/dashboard';
import { LeatestGrant } from './features/leatest-grant/leatest-grant';
import { UpcomingDeadline } from './features/upcoming-deadlines/upcoming-deadlines';
import { DeadlineFreeGrant } from './features/deadline-free-grants/deadline-free-grants';
import { DeadlineCalendar } from './features/deadline-calendar/deadline-calendar';
import { GrantsForORG } from './features/grants-for-org/grants-for-org';
import { GrantsForBUSI } from './features/grants-for-busi/grants-for-busi';
import { GrantsForINDI } from './features/grants-for-indi/grants-for-indi';
import { GrantDetails } from './features/grant-details/grant-details';
import { AdvanceSearch } from './features/advance-search/advance-search';
import { MyGrant } from './features/my-grant/my-grant';
import { MyFavorites } from './features/my-favorites/my-favorites';
import { MyArchives } from './features/my-archives/my-archives';
import { SavedSearch } from './features/saved-search/saved-search';
import { DownloadList } from './features/download-list/download-list';
import { MyInvoices } from './features/my-invoices/my-invoices';
import { DonorSearch } from './features/donor-search/donor-search';
import { FundingAlert } from './features/funding-alert/funding-alert';
import { AlertGrants } from './features/alert-grants/alert-grants';
import { UpdateProfile } from './features/update-profile/update-profile';
import { UpdatePayment } from './features/update-payment/update-payment';
import { ChangePassword } from './features/change-password/change-password';
import { SampleProposals } from './features/sample-proposal/sample-proposal';
import { SampleProposalDetails } from './features/sample-proposal-details/sample-proposal-details';
import { Ebooks } from './features/e-books/e-books';
import { EbookDetail } from './features/ebook-details/ebook-details';
import { TrainingVideos } from './features/training-videos/training-videos';
import { Articles } from './features/articles/articles';
import { ArticleDetail } from './features/article-detail/article-detail';
import { Webinars } from './features/webinars/webinars';
import { WebinarDetail } from './features/webinar-detail/webinar-detail';
import { Courses } from './features/courses/courses';
import { CourseDetail } from './features/course-detail/course-detail';
import { MyInvoiceDetails } from './features/my-invoice-details/my-invoice-details';
import { GrantByState } from './features/grant-by-state/grant-by-state';
import { GrantInsularArea } from './features/grant-insular-area/grant-insular-area';
import { GrantMap } from './features/grant-map/grant-map';
import { FullSiteSearch } from './features/full-site-search/full-site-search';
import { Login } from './features/login/login';
import { Home } from './features/home/home';
import { Pricing } from './features/pricing/pricing';
import { PremiumFeatures } from './features/premium-features/premium-features';
import { GrantCompare } from './features/grant-compare/grant-compare';
import { FundingInsights } from './features/funding-insights/funding-insights';
import { RecentlyViewed } from './features/recently-viewed/recently-viewed';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: '', component: Home, pathMatch: 'full' },
  { path: 'premium-features', component: PremiumFeatures },
  { path: 'pricing', component: Pricing },
  {
    path: '',
    component: Header,
    canActivate: [authGuard],
    canActivateChild: [authChildGuard, activeMemberGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'latest', component: LeatestGrant },
      { path: 'grants/upcoming-deadline', component: UpcomingDeadline },
      { path: 'grants/deadline-free', component: DeadlineFreeGrant },
      { path: 'grants/deadline-calendar', component: DeadlineCalendar },
      { path: 'grants-org', component: GrantsForORG },
      { path: 'grants-biz', component: GrantsForBUSI },
      { path: 'grants-ind', component: GrantsForINDI },
      { path: 'grant/:id', component: GrantDetails },
      { path: 'advanced-search', component: AdvanceSearch },
      { path: 'my-grants', component: MyGrant },
      { path: 'my-favorites', component: MyFavorites },
      { path: 'my-archives', component: MyArchives },
      { path: 'saved-searches', component: SavedSearch },
      { path: 'download-list', component: DownloadList },
      { path: 'my-invoices', component: MyInvoices },
      { path: 'donor-search', component: DonorSearch },
      { path: 'donor-awards/:donorId', component: DonorAwards },
      { path: 'funding-alerts', component: FundingAlert },
      { path: 'alert-grants', component: AlertGrants },
      { path: 'update-profile', component: UpdateProfile },
      { path: 'update-payment', component: UpdatePayment },
      { path: 'change-password', component: ChangePassword },
      { path: 'sample-proposals', component: SampleProposals },
      { path: 'sample-proposal/:id', component: SampleProposalDetails },
      { path: 'ebooks', component: Ebooks },
      { path: 'ebook/:id', component: EbookDetail },
      { path: 'training-videos', component: TrainingVideos },
      { path: 'articles', component: Articles },
      { path: 'article/:id', component: ArticleDetail },
      { path: 'webinars', component: Webinars },
      { path: 'webinar/:id', component: WebinarDetail },
      { path: 'courses', component: Courses },
      { path: 'course/:id', component: CourseDetail },
      { path: 'invoice/:id', component: MyInvoiceDetails },
      { path: 'grants/states-counties', component: GrantByState },
      { path: 'grants/insular-areas', component: GrantInsularArea },
      { path: 'grants/map', component: GrantMap },
      { path: 'search', component: FullSiteSearch },
      { path: 'compare', component: GrantCompare },
      { path: 'funding-insights', component: FundingInsights },
      { path: 'recently-viewed', component: RecentlyViewed },
    ],
  },
  { path: '**', redirectTo: '' },
];
