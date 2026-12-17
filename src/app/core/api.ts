import { Auth } from './auth';
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, catchError, filter, finalize, map, of, shareReplay, switchMap, tap, timeout } from 'rxjs';
import { parseSavedGrants } from './bookmarks';
import {
  AddBookmarkRequest,
  AddBookmarkResponse,
  AwardQuery,
  DonorAnalytics,
  DonorAwardDetail,
  DonorAwardPage,
  DonorDetail,
  DonorFacets,
  DonorOpportunities,
  DonorPage,
  DonorQuery,
  DonorRecipient,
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
  AlertSaveResponse,
  GetArchivesResponse,
  GetFavoritesResponse,
  GetInvoicesResponse,
  GetInvoiceResponse,
  AdvanceSearchRequest,
  AdvanceSearchResponse,
  StateCountyGrantsRequest,
  GetUSStateCountiesResponse,
  GetInsularAreasResponse,
  InsularAreaGrantsRequest,
  GrantsPagingRequest,
  GrantsPagingResponse,
  GetMemberResponse,
  UpdateMemberRequest,
  UpdateMemberResponse,
  GenerateResetTokenResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  PaymentDetailResponse,
} from '../../datatype';

import { environment } from '../../environments/environment';

// Request contract for the current webapi Alert endpoints.
// The IDs are numeric, while memberId is sent as a numeric string.
interface FundingAlertSavePayload {
  focusStates: Array<{ id: number; state: string }>;
  focusIssues: Array<{ id: number; issue: string }>;
  memberId: string;
  clientIP: string;
}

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

  /* ---------- BOOKMARK (Save grant) ---------- */
  addBookmark(payload: AddBookmarkRequest): Observable<AddBookmarkResponse> {
    return this.http.post<AddBookmarkResponse>(`${environment.web}/Bookmark/AddBookmark`, payload);
  }

  // Save, list aur remove teeno /Bookmark par hone chahiye.
  // (Pehle remove /Premium par tha: "success" aata tha par grant saved hi rehti thi.)
  removeBookmark(payload: RemoveBookmarkRequest, tries = 3): Observable<RemoveBookmarkResponse> {
    return this.http
      .post<RemoveBookmarkResponse>(`${environment.web}/Bookmark/RemoveBookmark`, payload)
      .pipe(
        switchMap((res) =>
          res?.successCode === 1 && payload.memberId && payload.referenceId
            ? this.confirmRemoved(payload, res, tries)
            : of(res),
        ),
      );
  }

  // Server ke "success" ke baad list dobara dekho: grant sach me hati ya nahi.
  // List me alag bookmark id mile (purani id / double entry) to usse dobara hatao.
  private confirmRemoved(
    payload: RemoveBookmarkRequest,
    res: RemoveBookmarkResponse,
    tries: number,
  ): Observable<RemoveBookmarkResponse> {
    return this.getBookmarks(payload.memberId).pipe(
      map((list) => parseSavedGrants(list)?.ids.get(Number(payload.referenceId))),
      catchError(() => of(undefined)), // list nahi mili: server ki baat maan lo
      switchMap((bookmarkId) => {
        if (bookmarkId === undefined) return of(res);
        if (bookmarkId && bookmarkId !== payload.bookmarkId && tries > 1) {
          return this.removeBookmark({ ...payload, bookmarkId }, tries - 1);
        }
        return of({
          ...res,
          successCode: 0,
          message: 'Could not remove this grant. Please try again.',
        });
      }),
    );
  }

  /* ---------- FILTER DROPDOWN APIs (pehle jaise, no cache) ---------- */
  // getStates(): Observable<GetStatesResponse> {
  //   return this.http.get<GetStatesResponse>(`${environment.apiUrl}/State/GetStates`);
  // }
  getStates(): Observable<GetStatesResponse> {
    return this.http.get<any>(`${environment.web}/State/GetStates`, { withCredentials: true }).pipe(
      map((res) => {
        const root = res?.data && !Array.isArray(res.data) ? res.data : res;
        const raw =
          root?.countryStates ??
          root?.countries ??
          root?.states ??
          root?.focusStates ??
          (Array.isArray(res?.data) ? res.data : res);
        const source = Array.isArray(raw) ? raw : [];

        return {
          status: res?.status,
          message: res?.message,
          countries: source
            .map((item: any) => ({
              countryid: Number(item?.countryid ?? item?.countryId ?? item?.stateId ?? item?.id),
              countryname: String(
                item?.countryname ??
                  item?.countryName ??
                  item?.stateName ??
                  item?.state ??
                  item?.name ??
                  '',
              ).trim(),
            }))
            .filter((item: any) => Number.isSafeInteger(item.countryid) && item.countryname),
        } as GetStatesResponse;
      }),
    );
  }

  // getIssues(): Observable<GetIssuesResponse> {
  //   return this.http.get<GetIssuesResponse>(`${environment.apiUrl}/Issue/GetIssues`);
  // }

  getIssues(): Observable<GetIssuesResponse> {
    return this.http.get<GetIssuesResponse>(`${environment.web}/USGrantIssue/GetIssues`, {
      withCredentials: true,
    });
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
  // getLatestGrants(payload: LatestGrantsRequest): Observable<LatestGrantsResponse> {
  //   return this.http.post<LatestGrantsResponse>(
  //     `${environment.apiUrl}/Grant/LatestGrantsSearch`,
  //     payload,
  //   );
  // }

  getLatestGrants(payload: LatestGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.web}/USGrants/LatestGrantsSearch`,
      payload,
    );
  }

  // getUpcomingGrants(payload: LatestGrantsRequest): Observable<LatestGrantsResponse> {
  //   return this.http.post<LatestGrantsResponse>(
  //     `${environment.apiUrl}/Grant/UpcomingGrantsSearch`,
  //     payload,
  //   );
  // }

  getUpcomingGrants(payload: LatestGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.web}/USGrants/UpcomingGrantsSearch`,
      payload,
    );
  }

  // getDeadlineFreeGrants(
  //   payload: DeadlineFreeGrantsRequest,
  // ): Observable<DeadlineFreeGrantsResponse> {
  //   return this.http.post<DeadlineFreeGrantsResponse>(
  //     `${environment.apiUrl}/Grant/DeadlineFreeSearch`,
  //     payload,
  //   );
  // }

  getDeadlineFreeGrants(
    payload: DeadlineFreeGrantsRequest,
  ): Observable<DeadlineFreeGrantsResponse> {
    return this.http.post<DeadlineFreeGrantsResponse>(
      `${environment.web}/USGrants/DeadlineFreeSearch`,
      payload,
    );
  }
  // Deadline Calendar page (response Latest jaisa hi hai, bas ek din ke grants)
  // getCalendarGrants(payload: CalendarGrantsRequest): Observable<LatestGrantsResponse> {
  //   return this.http.post<LatestGrantsResponse>(
  //     `${environment.apiUrl}/Grant/CalendarSearch`,
  //     payload,
  //   );
  // }

  getCalendarGrants(payload: CalendarGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.web}/USGrants/CalendarSearch`,
      payload,
    );
  }

  // Organization / Business / Individual grants (entityType se alag hote hain)
  // getEntityGrants(payload: EntitiesGrantsRequest): Observable<LatestGrantsResponse> {
  //   return this.http.post<LatestGrantsResponse>(
  //     `${environment.apiUrl}/Grant/USEntitiesSearch`,
  //     payload,
  //   );
  // }

  getEntityGrants(payload: EntitiesGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.web}/USGrants/USEntitiesSearch`,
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

  addToDownloadList(payload: MemberDownloadsRequest): Observable<MemberDownloadsResponse> {
    return this.http
      .post<MemberDownloadsResponse>(`${environment.core}/Member/GetMemberDownloads`, payload)
      .pipe(
        tap((res) => {
          if (res?.status === 1) this.downloadsCache = res;
        }),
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

  /* ---------- MY GRANTS (saved / bookmarked items) ---------- */
  // Request: { MemberId: "q4kvSpcHhvH7Ldy5EfUsZA||" }  (cookie wala encrypted member key)
  // Response: { status: 1, message, favorites: [...] }
  // getBookmarks(memberKey: string): Observable<any> {
  //   return this.http.post<any>(`${environment.apiUrl}/Bookmark/GetBookmarks`, {
  //     MemberId: memberKey,
  //   });
  // }

  // GET /Bookmark/GetBookmarks?MemberId=36. Use numeric account ID, not encrypted key.
  // Credentials are needed when the web API authenticates via session cookies.
  getBookmarks(memberId: number | string): Observable<any> {
    return this.http.get<any>(`${environment.web}/Bookmark/GetBookmarks`, {
      params: { MemberId: String(memberId) },
      withCredentials: true,
    });
  }

  /* ---------- ARCHIVE ---------- */
  // Response: { status: 1, message: "Record added successfully." }
  addOrUpdateArchive(payload: {
    memberIndex: string; // encrypted member key (cookie)
    recordIndex: string;
    refIndex: string; // encrypted record id
    refType: string; // jaise "OP"
    recIPAddress: string;
  }): Observable<any> {
    return this.http.post<any>(`${environment.core}/Member/AddOrUpdateArchive`, payload);
  }

  // Response: { status: 1, message: "Record deleted successfully." }
  deleteArchive(payload: {
    memberIndex: string;
    refIndex: string;
    refType: string;
  }): Observable<any> {
    return this.http.post<any>(`${environment.core}/Member/DeleteArchive`, payload);
  }

  /* ---------- DECRYPT (member key -> number memberId) ---------- */
  // Request: { data: "q4kvSpcHhvH7Ldy5EfUsZA||" }  ->  Response: { status: 1, data: "139118" }
  decryptData(data: string): Observable<any> {
    return this.http.post<any>(`${environment.core}/Master/Decrypt`, { data });
  }

  /* ---------- FUNDING ALERTS ---------- */
  // Member ne pehle se kya select kiya hai (memberId = number)
  // getAlertStates(memberId: number): Observable<any> {
  //   return this.http.get<any>(`${environment.web}/Alert/GetAlertStates`, {
  //     params: { memberId },
  //   });
  // }

  // getAlertAreas(memberId: number): Observable<any> {
  //   return this.http.get<any>(`${environment.web}/Alert/GetAlertAreas`, {
  //     params: { memberId },
  //   });
  // }

  // getAlertStates(memberId: number): Observable<any> {
  //   return this.http.get<any>(`${environment.apiUrl}/Alert/GetAlertStates`, {
  //     params: { memberId },
  //   });
  // }

  getAlertStates(memberId: number): Observable<any> {
    return this.http.get<any>(`${environment.web}/Alert/GetAlertStates`, {
      params: { memberId },
      withCredentials: true,
    });
  }

  // Response: { status: 1, fundingIssues: [{ id, issue }] }
  // getAlertAreas(memberId: number): Observable<any> {
  //   return this.http.get<any>(`${environment.apiUrl}/Alert/GetAlertAreas`, {
  //     params: { memberId },
  //   });
  // }

  getAlertAreas(memberId: number): Observable<any> {
    return this.http.get<any>(`${environment.web}/Alert/GetAlertAreas`, {
      params: { memberId },
      withCredentials: true,
    });
  }

  // addAlertStates(payload: AlertSaveRequest): Observable<AlertSaveResponse> {
  //   return this.http.post<AlertSaveResponse>(`${environment.web}/Alert/AddAlertStates`, payload);
  // }

  // addAlertAreas(payload: AlertSaveRequest): Observable<AlertSaveResponse> {
  //   return this.http.post<AlertSaveResponse>(`${environment.web}/Alert/AddAlertAreas`, payload);
  // }

  // addAlertStates(payload: AlertSaveRequest): Observable<AlertSaveResponse> {
  //   return this.http.post<AlertSaveResponse>(`${environment.apiUrl}/Alert/AddAlertStates`, payload);
  // }

  addAlertStates(payload: FundingAlertSavePayload): Observable<AlertSaveResponse> {
    return this.http.post<AlertSaveResponse>(`${environment.web}/Alert/AddAlertStates`, payload, {
      withCredentials: true,
    });
  }

  // addAlertAreas(payload: AlertSaveRequest): Observable<AlertSaveResponse> {
  //   return this.http.post<AlertSaveResponse>(`${environment.apiUrl}/Alert/AddAlertAreas`, payload);
  // }

  addAlertAreas(payload: FundingAlertSavePayload): Observable<AlertSaveResponse> {
    return this.http.post<AlertSaveResponse>(`${environment.web}/Alert/AddAlertAreas`, payload, {
      withCredentials: true,
    });
  }

  // Response: { status: 1, message: "Success", archives: [...] }
  getArchives(memberKey: string): Observable<GetArchivesResponse> {
    return this.http.get<GetArchivesResponse>(`${environment.core}/Member/GetArchives`, {
      params: { memberIndex: memberKey },
    });
  }

  // Response: { status: 1, message: "Success", favorites: [...] }
  // getFavorites(memberKey: string): Observable<GetFavoritesResponse> {
  //   return this.http.get<GetFavoritesResponse>(`${environment.core}/Bookmark/GetBookmarks`, {
  //     params: { MemberId: memberKey },
  //   });
  // }

  getFavorites(memberId: number | string): Observable<GetFavoritesResponse> {
    return this.http.get<GetFavoritesResponse>(`${environment.web}/Bookmark/GetBookmarks`, {
      params: { MemberId: memberId },
    });
  }

  // Response: { status: 1, message: "Success", invoices: [...] }
  // getInvoices(memberKey: string): Observable<GetInvoicesResponse> {
  //   return this.http.get<GetInvoicesResponse>(`${environment.core}/Member/GetInvoices`, {
  //     params: { MemberId: memberKey },
  //   });
  // }

  // POST /Invoice/GetInvoices -> { status: 200, successCode: 1, invoice: [...] }
  // Numeric memberIndex, not an encrypted member key.
  getInvoices(memberId: number | string): Observable<any> {
    return this.http.post<any>(
      `${environment.web}/Invoice/GetInvoices`,
      { memberIndex: String(memberId) },
      { withCredentials: true },
    );
  }

  // POST /Invoice/GetInvoiceById -> { status: 200, successCode: 1, invoice: {...} }
  // The ID here is invoiceIndex (e.g. 181), not invoiceNumber.
  getInvoice(id: string | number): Observable<any> {
    return this.http.post<any>(
      `${environment.web}/Invoice/GetInvoiceById`,
      { invoiceIndex: String(id) },
      { withCredentials: true },
    );
  }

  /* ---------- ADVANCE SEARCH ---------- */
  // Donor agencies ki list (sirf GET)
  // getDonorAgencies(): Observable<any> {
  //   return this.http.get<any>(`${environment.web}/Donor/GetDonorAgencies`);
  // }

  getDonorAgencies(): Observable<any> {
    return this.http.get<any>(`${environment.web}/Donor/GetDonorAgencies`);
  }

  // NOTE: baad me ye URL environment.ts me daal dena (jaise environment.premium)
  // advanceGrantsSearch(payload: AdvanceSearchRequest): Observable<AdvanceSearchResponse> {
  //   return this.http.post<AdvanceSearchResponse>(
  //     `${environment.apiUrl}/Grant/AdvanceGrantsSearch`,
  //     payload,
  //   );
  // }

  advanceGrantsSearch(payload: AdvanceSearchRequest): Observable<AdvanceSearchResponse> {
    return this.http.post<AdvanceSearchResponse>(
      `${environment.web}/USGrants/AdvanceGrantsSearch`,
      payload,
    );
  }

  // getGrantsByStateCounty(payload: StateCountyGrantsRequest): Observable<LatestGrantsResponse> {
  //   return this.http.post<LatestGrantsResponse>(
  //     `${environment.apiUrl}/Grant/GetGrantsByStateCounty`,
  //     payload,
  //   );
  // }

  getGrantsByStateCounty(payload: StateCountyGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.web}/USGrants/GetGrantsByStateCounty`,
      payload,
    );
  }

  // getUSStateCounties(stateId: number | string): Observable<GetUSStateCountiesResponse> {
  //   return this.http.get<GetUSStateCountiesResponse>(
  //     `${environment.apiUrl}/County/GetUSStateCountiesByStateId`,
  //     { params: { id: stateId } },
  //   );
  // }

  getUSStateCounties(stateId: number | string): Observable<GetUSStateCountiesResponse> {
    return this.http.get<GetUSStateCountiesResponse>(
      `${environment.web}/County/GetUSStateCountiesByStateId`,
      { params: { id: stateId } },
    );
  }

  // getInsularAreas(): Observable<GetInsularAreasResponse> {
  //   return this.http.get<GetInsularAreasResponse>(
  //     `${environment.apiUrl}/InsularArea/GetInsularAreas`,
  //   );
  // }

  getInsularAreas(): Observable<GetInsularAreasResponse> {
    return this.http.get<GetInsularAreasResponse>(`${environment.web}/InsularArea/GetInsularAreas`);
  }

  // getGrantsByInsularAreas(payload: InsularAreaGrantsRequest): Observable<LatestGrantsResponse> {
  //   return this.http.post<LatestGrantsResponse>(
  //     `${environment.apiUrl}/Grant/GetGrantsByInsularAreas`,
  //     payload,
  //   );
  // }

  // getGrantsByInsularAreas(payload: InsularAreaGrantsRequest): Observable<LatestGrantsResponse> {
  //   return this.http.post<LatestGrantsResponse>(
  //     `${environment.web}/InsularArea/GetInsularAreas`,
  //     payload,
  //   );
  // }

  getGrantsByInsularAreas(payload: InsularAreaGrantsRequest): Observable<LatestGrantsResponse> {
    return this.http.post<LatestGrantsResponse>(
      `${environment.web}/USGrants/GetGrantsByInsularAreas`,
      payload,
    );
  }

  /* ---------- DASHBOARD: endless grants list ---------- */
  // getUsGrantsPaging(payload: GrantsPagingRequest): Observable<GrantsPagingResponse> {
  //   return this.http.post<GrantsPagingResponse>(
  //     `${environment.web}/Premium/GetUsGrantsPaging`,
  //     payload,
  //   );
  // }

  getUsGrantsPaging(payload: GrantsPagingRequest): Observable<GrantsPagingResponse> {
    return this.http.post<GrantsPagingResponse>(
      `${environment.web}/USGrants/GetUsGrantsPaging`,
      payload,
    );
  }

  // patchGrantDetailCache(slug: string, patch: Record<string, any>): void {
  //   if (this.cachedKey !== slug || !this.cachedData) return;
  //   const target = this.cachedData.result ?? this.cachedData;
  //   Object.assign(target, patch);
  // }

  patchGrantDetailCache(slug: string, patch: Record<string, any>): void {
    if (this.cachedKey !== slug || !this.cachedData) return;
    const target = this.cachedData.result ?? this.cachedData;
    Object.assign(target, patch);
  }

  /* ---------- MEMBER PROFILE ---------- */
  // getMemberByEmail(emailId: string): Observable<GetMemberResponse> {
  //   return this.http.post<GetMemberResponse>(`${environment.web}/Member/GetMemberByEmailId`, {
  //     emailId,
  //     password: '',
  //     clientIP: '',
  //   });
  // }

  // Profile API: POST /Member/GetMemberByEmailId
  // Request: { emailId, password: '', clientIP: '' }
  // Response: { status: 200, successCode: 1, registeredMember: {...} }
  getMemberByEmail(emailId: string): Observable<GetMemberResponse> {
    return this.http.post<GetMemberResponse>(
      `${environment.web}/Member/GetMemberByEmailId`,
      { emailId, password: '', clientIP: '' },
      { withCredentials: true },
    );
  }

  // updateMember(payload: UpdateMemberRequest): Observable<UpdateMemberResponse> {
  //   return this.http.post<UpdateMemberResponse>(`${environment.web}/Member/UpdateMember`, payload);
  // }

  updateMember(payload: UpdateMemberRequest): Observable<UpdateMemberResponse> {
    return this.http.post<UpdateMemberResponse>(`${environment.web}/Member/UpdateMember`, payload, {
      withCredentials: true,
    });
  }

  // getMemberBookmarks(memberId: number | string): Observable<any> {
  //   return this.http.get<any>(`${environment.web}/Bookmark/GetBookmarks`, {
  //     params: { MemberId: memberId },
  //   });
  // }

  getMemberBookmarks(memberId: number | string): Observable<any> {
    return this.http.get<any>(`${environment.web}/Bookmark/GetBookmarks`, {
      params: { MemberId: memberId },
    });
  }

  // Keep this public method name for the existing UpdateProfile component.
  // It now uses the POST webapi endpoint and its registeredMember response.
  getMemberProfileByEmail(email: string): Observable<GetMemberResponse> {
    return this.getMemberByEmail(email);
  }
  /* ---------- CHANGE / FORGOT PASSWORD ---------- */
  // Forgot password: email par reset link bhejne ke liye
  generateResetToken(email: string): Observable<GenerateResetTokenResponse> {
    return this.http.post<GenerateResetTokenResponse>(`${environment.accountsUrl}/ForgotPassword`, {
      Email: email,
    });
  }

  // Change password (current + new password dono encrypted jate hain)
  resetPassword(payload: ResetPasswordRequest): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>(
      `${environment.core}/Member/ResetPassword`,
      payload,
    );
  }

  requestResetToken(email: string): Observable<GenerateResetTokenResponse> {
    return this.http.post<GenerateResetTokenResponse>(
      `${environment.accountsUrl}/GenerateResetToken`,
      { email },
    );
  }
  // Response: { status: 1, message: "Success", updatePage: { paymentMode, redirectUrl, redirectText, textMessage, learnMore } }
  // getPaymentDetail(memberKey: string): Observable<PaymentDetailResponse> {
  //   return this.http.get<PaymentDetailResponse>(`${environment.core}/Member/GetPaymentDetail`, {
  //     params: { Id: memberKey },
  //   });
  // }

  getPaymentDetail(memberId: number | string): Observable<PaymentDetailResponse> {
    return this.http.get<PaymentDetailResponse>(`${environment.web}/Member/GetPaymentDetail`, {
      params: { memberId },
    });
  }

  getMemberDashboardCount(memberId: number | string): Observable<any> {
    return this.http.get<any>(`${environment.web}/Member/MemberDashboardCount`, {
      params: { memberId },
    });
  }

  getMemberById(memberId: number | string): Observable<any> {
    return this.http.get<any>(`${environment.web}/Member/GetMemberById`, {
      params: { memberId },
    });
  }

  /* =====================================================
     DONORS + AWARD HISTORY  (backend/donor-service: IRS, USAspending, NIH, Grants.gov ka asli data)
     ===================================================== */
  private donorCache = new Map<string, { at: number; data: Observable<any> }>();

  // Wahi sawaal 5 minute me dobara aaye to purana jawab. Error yaad nahi rakhte, taaki Retry chale.
  private donorGet<T>(path: string, query: object = {}): Observable<T> {
    const params = new HttpParams({
      fromObject: Object.fromEntries(Object.entries(query).filter(([, v]) => v !== '' && v !== null)),
    });
    const url = `${environment.donorApi}${path}?${params}`;
    const old = this.donorCache.get(url);
    if (old && Date.now() - old.at < 300_000) return old.data;

    const data = this.http.get<T>(url).pipe(
      timeout(30_000),
      tap({ error: () => this.donorCache.delete(url) }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    if (this.donorCache.size > 200) this.donorCache.clear();
    this.donorCache.set(url, { at: Date.now(), data });
    return data;
  }

  getDonors({ states, areas, ids, ...rest }: DonorQuery): Observable<DonorPage> {
    // ids khali ho tab bhi bhejna hai: "Saved only" par 0 donor, sab nahi
    return this.donorGet('/donors', {
      ...rest,
      state: states,
      area: areas,
      ...(ids && { ids: ids.length ? ids : ['-'] }),
    });
  }

  getDonorFacets(): Observable<DonorFacets> {
    return this.donorGet('/donors/facets');
  }

  getDonor(id: string): Observable<DonorDetail> {
    return this.donorGet(`/donors/${encodeURIComponent(id)}`);
  }

  // Donor ke abhi khule hue grants (Grants.gov)
  getDonorOpportunities(id: string): Observable<DonorOpportunities> {
    return this.donorGet(`/donors/${encodeURIComponent(id)}/opportunities`);
  }

  getDonorAnalytics(id: string, query: Pick<AwardQuery, 'type' | 'from' | 'to'>): Observable<DonorAnalytics> {
    return this.donorGet(`/donors/${encodeURIComponent(id)}/analytics`, query);
  }

  getDonorAwards(id: string, query: AwardQuery): Observable<DonorAwardPage> {
    return this.donorGet(`/donors/${encodeURIComponent(id)}/awards`, query);
  }

  getDonorRecipient(id: string, recipientId: number): Observable<DonorRecipient> {
    return this.donorGet(`/donors/${encodeURIComponent(id)}/recipients/${recipientId}`);
  }

  getDonorAward(awardId: number): Observable<DonorAwardDetail> {
    return this.donorGet(`/awards/${awardId}`);
  }

  // Export CSV: wahi filter, saare record
  donorCsvUrl(id: string, { page, pageSize, ...query }: AwardQuery): string {
    const params = new HttpParams({
      fromObject: Object.fromEntries(Object.entries(query).filter(([, v]) => v !== '')),
    });
    return `${environment.donorApi}/donors/${encodeURIComponent(id)}/awards.csv?${params}`;
  }

  // "/filings/..." jaisa link ho to aage donor API ka pata
  donorSourceUrl(url: string): string {
    return url.startsWith('/') ? environment.donorApi + url : url;
  }

  /* =====================================================
     FUTURE API: RECENTLY VIEWED + CONTINUE WHERE YOU LEFT OFF
     Abhi sab LocalStorage se chalta hai (core/activity.service.ts). API ban jaye to:
     1) Neeche ke methods uncomment karo, URL apne backend ke hisaab se badlo
     2) Upar ke '../../datatype' import me RecentItem, WorkState jodo
     3) activity.service.ts me "FUTURE API" wali lines uncomment karo
     Response: { successCode: 1, message: "", result: ... }
     ===================================================== */
  // // result: [{ id, title, type, url, viewedAt }]  (viewedAt = milliseconds)
  // getRecentlyViewed(memberId: string): Observable<any> {
  //   return this.http.get<any>(`${environment.web}/Activity/GetRecentlyViewed`, {
  //     params: { memberId },
  //   });
  // }
  //
  // addRecentlyViewed(payload: RecentItem & { memberId: string }): Observable<any> {
  //   return this.http.post<any>(`${environment.web}/Activity/AddRecentlyViewed`, payload);
  // }
  //
  // removeRecentlyViewed(memberId: string, type: string, id: string): Observable<any> {
  //   return this.http.post<any>(`${environment.web}/Activity/RemoveRecentlyViewed`, {
  //     memberId,
  //     type,
  //     id,
  //   });
  // }
  //
  // clearRecentlyViewed(memberId: string): Observable<any> {
  //   return this.http.post<any>(`${environment.web}/Activity/ClearRecentlyViewed`, { memberId });
  // }
  //
  // // result: { search: { url, detail, note, savedAt, state }, latest: {...}, map: {...} }
  // getContinueActivity(memberId: string): Observable<any> {
  //   return this.http.get<any>(`${environment.web}/Activity/GetContinueActivity`, {
  //     params: { memberId },
  //   });
  // }
  //
  // saveContinueActivity(payload: {
  //   memberId: string;
  //   work: Partial<Record<string, WorkState>>;
  // }): Observable<any> {
  //   return this.http.post<any>(`${environment.web}/Activity/SaveContinueActivity`, payload);
  // }
}
