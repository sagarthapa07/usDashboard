import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, filter, finalize, of, shareReplay, tap } from 'rxjs';
import {
  AddBookmarkRequest,
  AddBookmarkResponse,
  CalendarGrantsRequest,
  DeadlineFreeGrantsRequest,
  DeadlineFreeGrantsResponse,
  EntitiesGrantsRequest,
  GetIssuesResponse,
  GetStatesResponse,
  LatestGrantsRequest,
  LatestGrantsResponse,
  RemoveBookmarkRequest,
  RemoveBookmarkResponse,
  SampleProposalSearchRequest,
  SampleProposalSearchResponse,
  MemberDownloadsRequest,
  MemberDownloadsResponse,
  EbookSearchRequest,
  EbookSearchResponse,
  LatestArticlesRequest,
  LatestArticlesResponse,
  ArticleBookmarkAddRequest,
  ArticleBookmarkAddResponse,
  ArticleBookmarkRemoveRequest,
  ArticleBookmarkRemoveResponse,
  ArticleDetailResponse,
  VideoSearchRequest,
  VideoSearchResponse,
  VideoDetailResponse,
  ResourceBookmarkAddRequest,
  ResourceBookmarkAddResponse,
  ResourceBookmarkRemoveRequest,
  ResourceBookmarkRemoveResponse,
  CourseSearchRequest,
  CourseSearchResponse,
  CourseDetailResponse,
  LatestWebinarsRequest,
  LatestWebinarsResponse,
  WebinarDetailResponse,
} from '../../datatype';

import { environment } from '../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class Api {
  constructor(
    private http: HttpClient,
    private router: Router,
  ) {
    // Page change hone par cache saaf karne ka rule:
    // URL "/grant/..." (details page) nahi hai to cache delete.
    // Matlab Latest -> Upcoming -> Deadline Free jaate hi cache khali.
    // Lekin Latest -> Details jaate time cache bacha rehta hai,
    // taaki details bina loading ke khule.
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        if (!e.urlAfterRedirects.startsWith('/grant/')) {
          this.clearCache();
        }
      });
  }

  /* =====================================================
     DETAIL CACHE (sirf EK grant ka)
     ===================================================== */

  // Abhi kis grant ka cache hai (slug)
  private cachedKey = '';
  // Us grant ka poora API response
  private cachedData: any = null;

  // Jis grant ki detail sabse last me maangi gayi (slug).
  // Ye isliye ki purani grant ka response der se aaye to wo naye wale ko overwrite na kare.
  private latestRequestedKey = '';

  // Request chal rahi ho to same grant ke liye dusri request na jaye
  private detailInflight = new Map<string, Observable<any>>();

  /* ---------- GRANT DETAIL API (single-entry cache) ---------- */
  getUsGrantDetail(payload: {
    friendlyURL: string;
    memberId: number;
    referenceId: number;
  }): Observable<any> {
    const key = payload.friendlyURL;

    // Ab jo grant maangi hai wahi "latest" hai
    this.latestRequestedKey = key;

    // Dusri grant select hui to purani grant ka cache delete
    if (this.cachedKey && this.cachedKey !== key) {
      this.cachedKey = '';
      this.cachedData = null;
    }

    // 1) Cache me yehi grant hai -> network nahi
    if (this.cachedKey === key && this.cachedData) {
      return of(this.cachedData);
    }

    // 2) Isi grant ki request already chal rahi hai -> wahi share karo
    const running = this.detailInflight.get(key);
    if (running) return running;

    // 3) Nayi request
    const req$ = this.http
      .post<any>(`${environment.web}/Premium/GetUsGrantDetailForURL`, payload)
      .pipe(
        // Sirf success par save hota hai (error par cache me kuch nahi jata).
        // Aur sirf tab jab ye abhi bhi latest requested grant hai.
        tap((res) => {
          if (this.latestRequestedKey === key) {
            this.cachedKey = key;
            this.cachedData = res;
          }
        }),
        finalize(() => this.detailInflight.delete(key)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

    this.detailInflight.set(key, req$);
    return req$;
  }

  // Details page ke liye: cache me ye slug ho to turant de do, warna null
  peekGrantDetail(slug: string): any | null {
    return this.cachedKey === slug ? this.cachedData : null;
  }

  /* ---------- CACHE CLEAR ---------- */
  // Page change par apne aap chalta hai (constructor ke router rule se).
  // Logout par ise manually call karna: this.api.clearCache();
  clearCache(): void {
    this.cachedKey = '';
    this.cachedData = null;
    this.latestRequestedKey = '';
    this.detailInflight.clear();
  }

  // ---------------------------------------------------------------------------------------------------------------------------------------------------
  // ---------------------------------------------------------------------------------------------------------------------------------------------------
  // ---------------------------------------------------------------------------------------------------------------------------------------------------

  /* ---------- BOOKMARK (Save grant) ---------- */
  addBookmark(payload: AddBookmarkRequest): Observable<AddBookmarkResponse> {
    return this.http.post<AddBookmarkResponse>(`${environment.web}/Premium/AddBookmark`, payload);
  }

  /* ---------- FILTER DROPDOWN APIs (pehle jaise, no cache) ---------- */
  getStates(): Observable<GetStatesResponse> {
    return this.http.get<GetStatesResponse>(`${environment.apiUrl}/State/GetStates`);
  }

  getIssues(): Observable<GetIssuesResponse> {
    return this.http.get<GetIssuesResponse>(`${environment.apiUrl}/Issue/GetIssues`);
  }

  getCounties(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/County/GetCounties`);
  }

  getDonorCountries(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/Country/GetDonorCountries`);
  }

  getFocusCountries(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/Country/GetFocusCountries`);
  }

  /* ---------- GRANT LIST APIs (no cache) ---------- */
  getLatestGrants(payload: LatestGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.apiUrl}/Grant/LatestGrantsSearch`,
      payload,
    );
  }

  getUpcomingGrants(payload: LatestGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.apiUrl}/Grant/UpcomingGrantsSearch`,
      payload,
    );
  }

  getDeadlineFreeGrants(
    payload: DeadlineFreeGrantsRequest,
  ): Observable<DeadlineFreeGrantsResponse> {
    return this.http.post<DeadlineFreeGrantsResponse>(
      `${environment.apiUrl}/Grant/DeadlineFreeSearch`,
      payload,
    );
  }
  // Deadline Calendar page (response Latest jaisa hi hai, bas ek din ke grants)
  getCalendarGrants(payload: CalendarGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.apiUrl}/Grant/CalendarSearch`,
      payload,
    );
  }

  removeBookmark(payload: RemoveBookmarkRequest): Observable<RemoveBookmarkResponse> {
    return this.http.post<RemoveBookmarkResponse>(
      `${environment.web}/Premium/RemoveBookmark`,
      payload,
    );
  }

  // Organization / Business / Individual grants (entityType se alag hote hain)
  getEntityGrants(payload: EntitiesGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.apiUrl}/Grant/USEntitiesSearch`,
      payload,
    );
  }
  /* ---------- SAMPLE PROPOSALS ---------- */
  getSampleProposals(
    payload: SampleProposalSearchRequest,
  ): Observable<SampleProposalSearchResponse> {
    return this.http.post<SampleProposalSearchResponse>(
      `${environment.core}/Proposal/ProposalSearch`,
      payload,
    );
  }

  getMemberDownloads(payload: MemberDownloadsRequest): Observable<MemberDownloadsResponse> {
    return this.http.post<MemberDownloadsResponse>(
      `${environment.core}/Member/GetMemberDownloads`,
      payload,
    );
  }

  /* ---------- MEMBER DOWNLOADS (ek baar fetch, phir cache) ---------- */
  private downloadsCache: MemberDownloadsResponse | null = null;

  // Cache me hai to API nahi chalegi. force=true par dobara fetch hoga.
  getMemberDownloadsCached(
    payload: MemberDownloadsRequest,
    force = false,
  ): Observable<MemberDownloadsResponse> {
    if (!force && this.downloadsCache) return of(this.downloadsCache);

    return this.getMemberDownloads(payload).pipe(
      tap((res) => {
        if (res?.status === 1) this.downloadsCache = res;
      }),
    );
  }

  clearDownloadsCache(): void {
    this.downloadsCache = null;
  }

  /* ---------- EBOOKS ---------- */
  getEbooks(payload: EbookSearchRequest): Observable<EbookSearchResponse> {
    return this.http.post<EbookSearchResponse>(`${environment.core}/eBook/eBookSearch`, payload);
  }

  /* ---------- ARTICLES ---------- */
  getLatestArticles(payload: LatestArticlesRequest): Observable<LatestArticlesResponse> {
    return this.http.post<LatestArticlesResponse>(
      `${environment.core}/Article/LatestArticles`,
      payload,
    );
  }

  // Article ko favorite karna (response me bookmark.id aata hai, remove ke liye wahi chahiye)
  addArticleBookmark(payload: ArticleBookmarkAddRequest): Observable<ArticleBookmarkAddResponse> {
    return this.http.post<ArticleBookmarkAddResponse>(
      `${environment.core}/bookmark/AddBookmark`,
      payload,
    );
  }

  removeArticleBookmark(
    payload: ArticleBookmarkRemoveRequest,
  ): Observable<ArticleBookmarkRemoveResponse> {
    return this.http.post<ArticleBookmarkRemoveResponse>(
      `${environment.core}/bookmark/Remove`,
      payload,
    );
  }

  // Article details (slug = url ka last part, memberId query me jata hai)
  getArticle(slug: string, memberId: string): Observable<ArticleDetailResponse> {
    return this.http.get<ArticleDetailResponse>(`${environment.core}/Article/GetArticle`, {
      params: { url: slug, MemberId: memberId },
    });
  }

  /* ---------- TRAINING VIDEOS ---------- */
  getVideos(payload: VideoSearchRequest): Observable<VideoSearchResponse> {
    return this.http.post<VideoSearchResponse>(`${environment.core}/Video/VideoSearch`, payload);
  }

  // url = slug (jaise "webinar-recording-structuring-ngo-operations-for-strategic-growth")
  getVideoDetail(url: string, memberId: string): Observable<VideoDetailResponse> {
    return this.http.get<VideoDetailResponse>(`${environment.core}/Video/GetVideo`, {
      params: { url, MemberId: memberId },
    });
  }

  /* ---------- BOOKMARK (Favorites: video, proposal, etc.) ---------- */
  addResourceBookmark(
    payload: ResourceBookmarkAddRequest,
  ): Observable<ResourceBookmarkAddResponse> {
    return this.http.post<ResourceBookmarkAddResponse>(
      `${environment.core}/bookmark/AddBookmark`,
      payload,
    );
  }

  removeResourceBookmark(
    payload: ResourceBookmarkRemoveRequest,
  ): Observable<ResourceBookmarkRemoveResponse> {
    return this.http.post<ResourceBookmarkRemoveResponse>(
      `${environment.core}/bookmark/Remove`,
      payload,
    );
  }

  /* ---------- COURSES ---------- */
  getCourses(payload: CourseSearchRequest): Observable<CourseSearchResponse> {
    return this.http.post<CourseSearchResponse>(`${environment.core}/Course/CourseSearch`, payload);
  }

  // Course details (slug = landingUrl ka last part, memberId query me jata hai)
  getCourse(slug: string, memberId: string): Observable<CourseDetailResponse> {
    return this.http.get<CourseDetailResponse>(`${environment.core}/Course/GetCourse`, {
      params: { url: slug, MemberId: memberId },
    });
  }

  /* ---------- WEBINARS ---------- */
  getWebinarArticles(payload: LatestWebinarsRequest): Observable<LatestWebinarsResponse> {
    return this.http.post<LatestWebinarsResponse>(
      `${environment.core}/Article/GetWebinarArticles`,
      payload,
    );
  }

  // Webinar details (slug = url ka last part, memberId query me jata hai)
  getWebinarDetail(slug: string, memberId: string): Observable<WebinarDetailResponse> {
    return this.http.get<WebinarDetailResponse>(`${environment.core}/Article/GetArticle`, {
      params: { url: slug, MemberId: memberId },
    });
  }
}





