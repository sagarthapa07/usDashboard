  // Dropdown ka ek item (State ya Area of Interest dono ke liye)
  export interface DropdownItem {
    id: string | number;
    name: string;
  }

  // Filter form ki values
  export interface GrantFilter {
    state: string | number;
    areaOfInterest: string | number;
    publishedFrom: string;
    publishedTo: string;
  }

  // Grant card ka data (saare design isi se chalenge)
  export interface GrantCardData {
    id: number | string;
    title: string;
    donor: string;
    amount: string; // "$5,000-$25,000" ya "Not Available"
    state: string;
    category: string; // "Community Development"
    deadline: string; // ISO date: '2026-11-03'
    posted?: string; // ISO date (detailed design me dikhta hai)
    type?:
      | 'Grant'
      | 'Program'
      | 'Fellowship'
      | 'Scholarship'
      | 'Events'
      | 'Training'
      | 'Awards, Prizes and Challenges';
    description?: string; // row design me selected hone par dikhta hai
    isNew?: boolean; // row design me "NEW" badge
    source?: GrantSource; // 'federal' ya 'foundation' (Latest page ke tabs ke liye)
    icon: string; // bootstrap icon class, jaise 'bi-geo-alt'
    tone: string; // blue, red, indigo, gold, pink, slate, green, purple, teal, orange
    isFav?: boolean;
    eligibility?: string[];
    orgType?: string;
    image?: string;
    url?: string;
  }
  export type ResourceType = 'proposal' | 'ebook' | 'article' | 'video' | 'course';

  export interface ResourceData {
    id: number | string;
    type: ResourceType;
    title: string;
    icon: string;
    tone: string;
    date?: string;
    category?: string;
    tags?: string[];
    excerpt?: string;
    fileSize?: string;
    pages?: number;
    presenter?: string;
    minutes?: number;
    readMinutes?: number;
    author?: string;
    quick?: boolean;
    isFav?: boolean;
  }

  // Advanced Search ke filter ki values
  export interface AdvancedFilterValue {
    dateBy: string;
    from: string;
    to: string;
    states: (string | number)[];
    areas: (string | number)[];
    grantSizes: string[];
    grantTypes: string[];
    donors: (string | number)[];
  }

  export type SearchBarType = 'all' | 'Grant' | 'Fellowship' | 'Scholarship' | 'Program';

  export interface SearchBarValue {
    keyword: string;
    type: SearchBarType;
    closingSoon: boolean;
    includeExpired: boolean;
    ongoingGrants?: boolean;
  }

  /* =====================================================
    LEFTBAR ke types
    ===================================================== */
  // Chhota link (panel ke andar ya accordion ke andar)
  export interface SubLink {
    key: string; // unique id (active tab pehchanne ke liye)
    label: string; // screen par dikhne wala naam
  }

  // Accordion group (jaise "Funds For NGOs")
  export interface AccordionGroup {
    id: string;
    label: string;
    links: SubLink[];
  }

  // Ek poora panel (Grants, Resources, Alerts, Profile)
  export interface Panel {
    id: string;
    title: string;
    subtitle: string;
    icon: string;
    groups: AccordionGroup[]; // accordion wale (upar dikhte hain)
    links: SubLink[]; // normal links (accordion ke neeche)
  }

  // Main menu ki ek entry: label, link ya drill (panel kholne wala button)
  export type MenuEntry =
    | { type: 'label'; label: string }
    | { type: 'link'; label: string; key: string; icon: string }
    | { type: 'drill'; label: string; panel: string; icon: string; badge?: number };

  export interface BrandInfo {
    logo: string;
    name: string;
    tagline: string;
  }

  export interface HelpButtonInfo {
    url: string; // naye tab me khulta hai
    label: string;
    icon: string;
  }

  /* =====================================================
    TOPBAR ke types
    ===================================================== */
  export interface TopbarUser {
    name: string;
    initials: string;
    plan: string;
  }

  export interface TopbarMenuLink {
    label: string;
    path: string;
  }

  /* =====================================================
    SEARCH HERO ke type chips
    ===================================================== */
  export interface SearchTypeChip {
    key: SearchBarType;
    label: string;
    icon: string;
  }

  /* =====================================================
    LATEST GRANTS page ke types
    ===================================================== */
  export type GrantSource = 'federal' | 'foundation';

  export type LatestTabKey = 'all' | 'new' | 'soon' | 'federal' | 'foundation';

  export interface LatestTab {
    key: LatestTabKey;
    label: string;
    icon: string; // bootstrap icon
  }

  export type SortKey = 'newest' | 'deadline' | 'title';

  export interface SortOption {
    key: SortKey;
    label: string;
  }

  // Page ke upar ka heading
  export interface PageHeading {
    eyebrow: string;
    title: string;
    subtitle: string;
  }

  /* =====================================================
    FOOTER ke types
    ===================================================== */
  export interface FooterLink {
    label: string;
    path?: string; // path nahi hai to plain text dikhega
  }

  export interface FooterColumn {
    title: string;
    links: FooterLink[];
  }

  export interface FooterInfo {
    about: string;
    social: string[];
    columns: FooterColumn[]; // <- changed
    email: string;
    phone: string;
    address: string;
    helpLabel: string;
    legal: string[];
  }

  // Related carousel ka ek card
  export interface RelatedGrant {
    id: number | string;
    title: string;
    label: string; // card ke neeche-left me bada text (DIRECT SERVICES, TEXAS...)
    icon: string;
    tone: string;
    posted: string;
  }

  // Details page ka poora data
  export interface GrantDetail {
    id: string;
    title: string;
    shortTitle: string;
    intro: string;
    image?: string;
    posted: string;
    deadline: string; // '' = Ongoing
    grantSize: string;
    duration: string;
    donor: string;
    category: string;
    overview: OverviewBlock[];
    focusAreas: string[];
    counties: string[];
    states: string[];
    websiteUrl: string;
    relatedState: RelatedGrant[];
    relatedThematic: RelatedGrant[];
  }

  // Overview ka ek tukda (heading / paragraph / list / link)
  export interface OverviewBlock {
    type: 'p' | 'h' | 'sub' | 'ul' | 'link';
    text?: string; // p, h, sub, aur link ke aage ka text
    items?: string[]; // ul ke points
    name?: string; // link ka text
    url?: string; // link ka url
    after?: string; // link ke baad ka text (jaise ".")
  }

  /* =====================================================
    ADVANCED SEARCH ke options
    ===================================================== */
  export interface GrantSizeOption {
    key: string; // AdvancedFilterValue.grantSizes me yahi key jayegi
    label: string;
    min: number; // 0 = koi lower limit nahi
    max: number; // Infinity = koi upper limit nahi
    unknown?: boolean; // true => "Not Available" wale grants
  }

  export interface DateByOption {
    key: 'posted' | 'deadline';
    label: string;
  }

  export interface MultiFilterConfig {
    key: 'states' | 'areas' | 'donors';
    label: string;
    placeholder: string;
    icon: string;
  }

  /* ===== MY GRANTS ===== */
  export type MyGrantStatus = 'saved' | 'inprogress' | 'submitted' | 'awarded' | 'declined';

  export interface MyGrantStatusOption {
    key: MyGrantStatus;
    label: string;
    icon: string; // bootstrap icon
  }

  // User ne jo grant track ki hai uska ek item
  export interface MyGrantItem {
    id: number | string; // grant ki id (details page isi se khulta hai)
    title: string;
    donor: string;
    amount: string;
    state: string;
    category: string;
    deadline: string; // '' = Ongoing
    type?: 'Grant' | 'Program' | 'Fellowship' | 'Scholarship';
    status: MyGrantStatus;
    addedOn: string; // ISO date
    note: string;
  }

  export interface SavedGrantItem {
    id: string | number;
    title: string;
    description: string;
    amount: string;
    deadline: string;
    category: string;
    donor: string;
    thumb: 'bank' | 'star' | 'edu';
    favorite: boolean;
    addedOn: string;
  }

  /* ===== MY FAVORITES (collections) ===== */
  export type FavKind = 'funding' | 'proposal' | 'ebook' | 'article' | 'video' | 'course' | 'donor';

  export interface FavCollection {
    kind: FavKind;
    label: string; // card ka title
    single: string; // drawer me item ke upar chhota label
    icon: string; // bootstrap icon
    preview: number; // card me kitne bullet titles dikhane hain
    emptyText?: string;
    emptyCta?: string;
  }

  export interface FavItem {
    id: string | number; // bookmark id (remove ke liye yahi chahiye)
    kind: FavKind;
    title: string;
    meta: string; // donor / presenter / category
    tone: string; // thumbnail ka colour (image na ho tab)
    icon: string;
    addedOn: string; // YYYY-MM-DD
    deadline?: string; // sirf funding items ke liye
    image?: string;
    url?: string; // "opportunity/op/<slug>"
    recordId?: string; // encrypted record id (archive ke liye)
    refType?: string; // "OP", "SP", ...
  }

  export interface ArchivedGrantItem {
    id: string | number; // archive record ki id
    grantId: string | number; // asli grant ki id (View Grant isi se khulega)
    title: string;
    description: string;
    amount: string;
    deadline: string; // YYYY-MM-DD
    category: string;
    donor: string;
    icon: string; // bootstrap icon
    tone: string; // thumbnail colour: red, gold, green, blue...
    archivedOn: string; // YYYY-MM-DD
  }

  /* ===== SAVED SEARCHES ===== */
  export type AlertFreq = 'off' | 'daily' | 'weekly' | 'monthly';
  export type SavedSearchSortKey = 'recent' | 'name' | 'matches';

  export interface SavedSearchSortOption {
    key: SavedSearchSortKey;
    label: string;
  }

  export interface AlertOption {
    key: AlertFreq;
    label: string;
  }

  export interface SavedSearchItem {
    id: string | number;
    name: string;
    savedOn: string; // YYYY-MM-DD
    chips: string[]; // filters ke chhote tags
    matches: number; // abhi kitni grants match karti hain
    newThisWeek: number;
    alert: AlertFreq;
    params?: Record<string, string>; // Advanced Search ko bhejne wale filters
  }

  /* ===== DOWNLOAD LIST ===== */
  export interface DownloadItem {
    id: number | string;
    title: string;
    done: boolean; // true = download ho chuka
    url?: string; // real file ka link (nahi hai to dummy .txt download hoga)
    area?: string; // cover ke icon / subtitle ke liye (optional)
  }

  export interface DownloadPageText {
    title: string;
    subtitle: string;
    heading: string;
    noteStart: string; // "... up to" (iske baad limit bold me aata hai)
    noteMiddle: string; // "... sample proposals in a year ... and up to" (iske baad monthly limit)
    noteEnd: string; // baaki line
    addMore: string;
    downloadAll: string;
    emptyTitle: string;
    emptyText: string;
    emptyCta: string;
  }

  /* ===== MY INVOICES ===== */
  export type InvoiceStatus = 'Success' | 'Pending' | 'Failed';

  export interface InvoiceItem {
    recordId?: string; // API ki invoice id (details page isi se khulta hai)
    id: string; // 'USIN-202409-00008/USD-01'
    date: string; // YYYY-MM-DD (invoice ki date)
    plan: string; // 'USD 1'
    net: string; // 'USD 1'
    via: string; // 'Stripe', 'InstaMojo'
    dur: string; // '1 Year'
    end: string; // YYYY-MM-DD (plan kab tak chalega)
    status: InvoiceStatus;
  }

  /* ===== INVOICE DETAILS (API) ===== */
  export interface InvoiceDetail {
    id: string;
    invoiceNumber: string;
    invoiceDate: string;
    firstName: string | null;
    lastName: string | null;
    address: string | null;
    cityname: string | null;
    statename: string | null;
    country: string | null;
    zipcode: string | null;
    emailAddress: string | null;
    phoneNumber: string | null;
    invStatus: string | null;
    planName: string | null;
    planAmount: number;
    planActivationDate: string | null;
    planDuration: number;
    planDurationUnit: string | null;
    planExpiryDate: string | null;
    extendedExpiryDate: string | null;
    couponCode: string | null;
    discountAmount: number;
    miscAdd: number;
    remarkForMiscAdd: string | null;
    miscLess: number;
    remarkForMiscLess: string | null;
    netTaxableAmount: number;
    currency: string | null;
    cgstpercent: number;
    cgstamount: number;
    sgstpercent: number;
    sgstamount: number;
    igstpercent: number;
    igstamount: number;
    totalGst: number;
    netInvoiceAmount: number;
    paymentMode: string | null;
  }

  export interface GetInvoiceResponse {
    status: number;
    message: string;
    invoice: InvoiceDetail | null;
  }

  export interface InvoicePageText {
    title: string;
    subtitle: string;
    emptyText: string;
  }

  /* ===== DONOR SEARCH ===== */
  // Data "backend/donor-service" se (IRS, USAspending, NIH). null = official record me nahi hai
  export interface DonorItem {
    id: string; // "ein-562618866" | "agency-417" | "nih-nci"
    kind: 'Private Foundation' | 'Federal Agency' | 'NIH Institute';
    name: string;
    ein: string | null;
    agencyCode: string | null;
    abbreviation: string | null;
    parent: string | null; // agency kis department ki hai
    city: string | null;
    state: string | null;
    website: string | null;
    mission: string | null;
    assets: number | null;
    assetsYear: number | null;
    areas: string[]; // funding interests
    latestDate: string | null; // sabse nayi filing / award, YYYY-MM-DD
    amountType: DonorAmountType;
    awards: number;
    total: number;
    firstYear: number;
    lastYear: number;
    acceptsApplications: boolean | null;
    applicationInfo: string | null;
    applicationDeadline: string | null;
    applicationLimits: string | null;
    hasOpportunities: boolean;
  }

  // Chaaron rakam alag cheezein hain, kabhi ek saath nahi jodte
  export type DonorAmountType = 'paid' | 'approved_future' | 'obligated' | 'awarded';

  export interface DonorQuery {
    q: string;
    states: string[];
    focus: string[];
    areas: string[];
    ids: string[] | null; // "Saved only" ke liye
    sort: DonorSortKey;
    page: number;
    pageSize: number;
  }

  export interface DonorPage {
    total: number;
    items: DonorItem[];
  }

  export interface DonorFacets {
    states: string[];
    focus: string[];
    areas: string[];
    updated: string | null;
  }

  export interface DonorDetail extends DonorItem {
    similar: Pick<DonorItem, 'id' | 'name' | 'kind' | 'city' | 'state'>[];
    types: { type: DonorAmountType; firstYear: number; lastYear: number; awards: number }[];
    filings: {
      objectId: string;
      year: number;
      submitted: string | null;
      reported: number | null; // IRS form par likha total
      itemized: number; // humara jod
      unitemized: number; // "See attached" wali rakam
    }[];
  }

  export interface DonorOpportunities {
    total: number;
    items: {
      number: string;
      title: string;
      status: string;
      posted: string | null;
      closes: string | null;
      url: string;
    }[];
  }

  /* ===== DONOR AWARD HISTORY ===== */
  export interface AwardSlice {
    awards: number;
    total: number;
  }

  export interface AwardEdge {
    amount: number;
    year: number;
    name: string;
    recipientId: number;
    kind: 'org' | 'individual';
  }

  export interface DonorAnalytics extends AwardSlice {
    type: DonorAmountType;
    from: number;
    to: number;
    outlays: number | null;
    average: number | null;
    median: number | null;
    recipients: number;
    individuals: number;
    largest: AwardEdge | null;
    smallest: AwardEdge | null;
    firstTime: number;
    repeat: number;
    years: (AwardSlice & { year: number })[];
    states: (AwardSlice & { state: string })[]; // 'OUTSIDE' = US ke bahar ya pata nahi
    categories: (AwardSlice & { category: string })[]; // 'NONE' = category pata nahi
    unitemized: number;
  }

  export type AwardSortKey = 'name' | 'state' | 'year' | 'amount' | 'category';

  export interface AwardQuery {
    type: DonorAmountType;
    from: number;
    to: number;
    q: string;
    year: string;
    state: string;
    category: string;
    min: string;
    max: string;
    sort: AwardSortKey;
    dir: 'asc' | 'desc';
    page: number;
    pageSize: number;
  }

  export interface DonorAward {
    id: number;
    recipientId: number;
    name: string;
    kind: 'org' | 'individual';
    city: string | null;
    state: string | null;
    country: string | null;
    ein: string | null;
    uei: string | null;
    type: DonorAmountType;
    amount: number;
    outlays: number | null;
    year: number;
    awardDate: string | null;
    startDate: string | null;
    endDate: string | null;
    title: string | null;
    purpose: string | null;
    category: string | null;
    categorySource: 'NTEE' | 'purpose' | 'program' | 'mechanism' | null;
    officialId: string;
    source: string;
    sourceUrl: string; // "/filings/..." ho to donor API ke aage lagta hai
  }

  export interface DonorAwardPage {
    total: number;
    amount: number;
    items: DonorAward[];
  }

  // Official API se live jaankari
  export interface DonorAwardDetail extends DonorAward {
    official: { text: string | null; facts: [string, string | number, 'money'?][] } | null;
    filing: {
      submitted: string | null;
      reported: number | null;
      itemized: number;
      unitemized: number;
    } | null;
  }

  export interface DonorRecipient {
    id: number;
    name: string;
    kind: 'org' | 'individual';
    city: string | null;
    state: string | null;
    country: string | null;
    ein: string | null;
    uei: string | null;
    totals: (AwardSlice & { type: DonorAmountType; firstYear: number; lastYear: number })[];
    awards: DonorAward[];
    others: (AwardSlice & {
      id: string;
      name: string;
      kind: string;
      type: DonorAmountType;
      firstYear: number;
      lastYear: number;
      exact: boolean; // true = UEI / EIN se mila, false = naam aur state se
    })[];
  }

  export type DonorSortKey = 'newest' | 'az' | 'za' | 'country';

  export interface DonorSortOption {
    key: DonorSortKey;
    label: string;
  }

  export type DonorFilterKey = 'countries' | 'focuses' | 'areas';

  export interface DonorFilterValue {
    countries: string[];
    focuses: string[];
    areas: string[];
  }

  export interface DonorFilterSection {
    key: DonorFilterKey;
    label: string;
    icon: string; // bootstrap icon
    placeholder: string;
    empty: string;
  }

  export interface DonorPopularSearch {
    label: string;
    area: string; // click par ye area filter lagega
  }

  export type DonorChipKey = 'keyword' | DonorFilterKey | 'saved';

  export interface DonorChip {
    key: DonorChipKey;
    label: string;
  }

  export interface DonorPageText {
    titleStart: string;
    titleAccent: string;
    subtitle: string;
    tutorialBtn: string;
    searchPlaceholder: string;
    searchBtn: string;
    filterTitle: string;
    popularTitle: string;
    savedLabel: string;
    emptyTitle: string;
    emptyText: string;
    emptySavedTitle: string;
    emptySavedText: string;
    resetBtn: string;
    tutorialTitle: string;
    tutorialSteps: string[];
  }

  /* ===== Funding Alert ===== */
  export type FundingAlertFrequency = 'Daily' | 'Weekly' | 'Monthly';

  export type FundingAlertPickerKey = 'states' | 'areas';

  export interface FundingAlertPickerConfig {
    key: FundingAlertPickerKey;
    title: string;
    icon: string;
    placeholder: string;
    noun: string; // "states" / "thematic areas"
    emptyText: string; // kuch select na ho to
  }

  export interface FundingAlertFreqOption {
    key: FundingAlertFrequency;
    title: string;
    sub: string;
  }

  export interface FundingAlertStep {
    title: string;
    text: string;
  }

  export interface FundingAlertSettings {
    states: string[];
    areas: string[];
    frequency: FundingAlertFrequency;
  }

  export interface FundingAlertPageText {
    title: string;
    tipTitle: string;
    tipText: string;
    tutorialBtn: string;
    deliveryTitle: string;
    deliverySub: string;
    checklist: string[];
    sendTitle: string;
    sendText: string;
    previewTitle: string;
    previewTag: string;
    previewNote: string;
    previewEmpty: string;
    howTitle: string;
    howSub: string;
    steps: FundingAlertStep[];
    tipBold: string;
    tipBody: string;
    unsaved: string;
    savedToast: string;
    tutorialUrl: string;
  }

  /* ===== Alert Grants ===== */
  export type AlertGrantSort = 'newest' | 'deadline' | 'relevant';

  export interface AlertGrantSortOption {
    key: AlertGrantSort;
    label: string;
  }

  export interface AlertGrantFilters {
    state: string;
    area: string;
    from: string;
    to: string;
  }

  export interface AlertGrantsPageText {
    title: string;
    subtitle: string;
    editBtn: string;
    stateLabel: string;
    stateAll: string;
    areaLabel: string;
    areaAll: string;
    fromLabel: string;
    toLabel: string;
    searchBtn: string;
    resetBtn: string;
    listTitle: string;
    noAreasText: string;
    setupBtn: string;
    noMatchText: string;
    noAreaChips: string;
  }

  /* ===== UPDATE PROFILE ===== */
  export interface ProfileNotifications {
    newGrants: boolean;
    deadlines: boolean;
    webinars: boolean;
    product: boolean;
  }

  export interface ProfileData {
    name: string;
    role: string;
    email: string;
    phone: string;
    bio: string;
    org: string;
    orgType: string;
    budget: string;
    web: string;
    address: string;
    city: string;
    zip: string;
    state: string;
    country: string;
    interests: string[];
    notifications: ProfileNotifications;
    photo: string; // base64 / url ('' = initials dikhengi)
  }

  export type ProfileSectionKey = 'personal' | 'org' | 'address' | 'interests' | 'notifications';

  export interface ProfileSection {
    key: ProfileSectionKey;
    id: string; // scroll ke liye element id
    label: string;
    title: string;
    subtitle: string;
  }

  export interface ProfileBadge {
    label: string;
    ok?: boolean; // true => green dot wala badge
  }

  export interface ProfileNotifOption {
    key: keyof ProfileNotifications;
    title: string;
    sub: string;
  }

  /* ===== UPDATE PAYMENT DETAILS ===== */
  export interface PaymentCard {
    brand: string; // 'Visa', 'Mastercard'
    last4: string; // '4242'
    exp: string; // '08/27'
    updatedOn: string; // YYYY-MM-DD
  }

  export interface PaymentPlanInfo {
    plan: string; // 'Professional membership'
    nextRenewal: string; // YYYY-MM-DD
    autopay: boolean;
  }

  export interface PaymentStep {
    title: string;
    text: string;
  }

  export interface PaymentPageText {
    title: string;
    subtitle: string;
    cardTitle: string;
    autopayOn: string;
    autopayOff: string;
    holderLabel: string;
    expiresLabel: string;
    planLabel: string;
    renewalLabel: string;
    receiptsLabel: string;
    updatedLabel: string;
    updateBtn: string;
    note: string;
    howTitle: string;
    steps: PaymentStep[];
    secTitle: string;
    secText: string;
    invoicesLink: string;
    dialogTitle: string;
    dialogText: string;
    dialogNo: string;
    dialogGo: string;
    dialogGoing: string;
    toastUpdated: string;
  }

  /* ===== CHANGE PASSWORD ===== */
  export type PasswordFieldKey = 'current' | 'next' | 'confirm';
  export type PasswordRuleKey = 'len' | 'case' | 'num' | 'sym' | 'diff';

  export interface PasswordFieldConfig {
    key: PasswordFieldKey;
    label: string; // input ke upar ka label
    autocomplete: 'current-password' | 'new-password';
  }

  export interface PasswordRule {
    key: PasswordRuleKey; // component isi key se rule check karta hai
    label: string; // sidebar list me dikhne wala text
  }

  // Form submit par API ko bhejne wala data
  export interface PasswordChangePayload {
    currentPassword: string;
    newPassword: string;
    signOutOthers: boolean;
  }

  // API error: kaun si field galat hai aur kya message dikhana hai
  export interface PasswordChangeError {
    field: 'current' | 'next';
    msg: string;
  }

  // User ki password info (API se aayegi)
  export interface PasswordInfo {
    lastChanged: string; // YYYY-MM-DD ('' = kabhi nahi badla)
    email: string; // reset link is email par jayega
  }

  export interface PasswordPageText {
    title: string;
    subtitle: string;
    forgotBtn: string;
    capsText: string;
    saveBtn: string;
    savingBtn: string;
    lastChangedLabel: string;
    neverChanged: string;
    rulesTitle: string;
    tipsTitle: string;
    tips: string[];
    signOutTitle: string; // ADD
    signOutSub: string; // ADD
    mismatch: string;
    match: string;
    genericError: string;
    toastDone: string;
    currentRequired: string;
    rulesNotMet: string;
    confirmRequired: string;
    sessionError: string;
    // Forgot password dialog
    fpTitle: string;
    fpTextBefore: string; // "... reset link to" (iske baad email bold me aata hai)
    fpTextAfter: string;
    fpSentTitle: string;
    fpSentBefore: string;
    fpSentAfter: string;
    fpCancel: string;
    fpSend: string;
    fpSending: string;
    fpResend: string;
    fpResendIn: string; // "Resend in" (iske baad 30s aata hai)
    fpDone: string;
    fpError: string;
  }

  /* ===== SAMPLE PROPOSALS ===== */
  export interface SampleProposal {
    id: number | string;
    title: string;
    area: string; // Area of interest (pills + dropdown filter isi se chalte hain)
    subArea: string; // card par neela chhota tag (jaise "Conservation")
    fileSize: string; // '2.3 MB'
    pages: number;
    updatedOn: string; // YYYY-MM-DD
    colorFrom: string; // generated book cover ka gradient start
    colorTo: string; // gradient end
    coverImg?: string; // real cover image ka url (hai to wahi dikhegi)
    pdfUrl?: string;
    summary?: string;
    topics?: string[];
  }

  export interface SampleProposalTagColor {
    bg: string;
    text: string;
  }

  export interface SampleProposalPageText {
    eyebrow: string;
    title: string;
    subtitle: string;
    tutorialLink: string;
    tutorialUrl: string;
    searchPlaceholder: string;
    searchAria: string;
    areaLabel: string;
    areaAll: string;
    selectAll: string;
    areaSearchPlaceholder: string;
    areaNothing: string;
    areasSelectedSuffix: string;
    pillAll: string;
    pillMore: string;
    countSingular: string;
    countPlural: string;
    coverTag: string;
    coverBrand: string;
    pdfLabel: string;
    pagesLabel: string;
    updatedLabel: string;
    viewBtn: string;
    addToList: string;
    inList: string;
    addToListHint: string;
    emptyTitle: string;
    emptyText: string;
    emptyBtn: string;
    prev: string;
    next: string;
    loading: string;
  }

  export interface Ebook {
    id: number | string;
    title: string;
    area: string;
    subArea: string;
    fileSize: string;
    pages: number;
    updatedOn: string;
    colorFrom: string;
    colorTo: string;
    coverImg?: string;
    pdfUrl?: string;
    summary?: string;
    topics?: string[];
  }

  export interface EbookPageText {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchAria: string;
    areaLabel: string;
    areaAll: string;
    selectAll: string;
    areaSearchPlaceholder: string;
    areaNothing: string;
    areasSelectedSuffix: string;
    pillAll: string;
    pillMore: string;
    countSingular: string;
    countPlural: string;
    coverTag: string;
    coverBrand: string;
    pdfLabel: string;
    pagesLabel: string;
    updatedLabel: string;
    viewBtn: string;
    downloadBtn: string;
    emptyTitle: string;
    emptyText: string;
    emptyBtn: string;
    loading: string;
  }

  /* ===== TRAINING VIDEOS ===== */
  export type TrainingVideoSortKey = 'newest' | 'az' | 'shortest';

  export interface TrainingVideoSortOption {
    key: TrainingVideoSortKey;
    label: string;
  }

  export interface TrainingVideoCategory {
    name: string;
    colorFrom: string;
    colorTo: string;
  }

  export interface TrainingVideoPresenter {
    name: string;
    role: string;
    bio: string;
    photo?: string;
  }

  export interface TrainingVideoAttachment {
    name: string;
    url: string;
  }

  export interface TrainingVideoCaption {
    label: string;
    lang: string;
    src: string;
    isDefault?: boolean;
  }

  export interface TrainingVideo {
    id: number | string;
    title: string;
    category: string;
    presenter: string;
    minutes: number;
    postedOn: string;
    videoUrl?: string;
    description?: string;
    attachments?: TrainingVideoAttachment[];
    captions?: TrainingVideoCaption[];
  }

  export interface TrainingVideoPageText {
    eyebrow: string;
    title: string;
    subtitle: string;
    areaLabel: string;
    areaAll: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchAria: string;
    searchBtn: string;
    resetBtn: string;
    pillAll: string;
    sortLabel: string;
    showingLabel: string;
    ofLabel: string;
    countSingular: string;
    countPlural: string;
    minutesUnit: string;
    playAria: string;
    emptyTitle: string;
    emptyText: string;
    prev: string;
    next: string;
    modalTitlePrefix: string;
    descriptionTemplate: string;
    defaultRole: string;
    attachmentsTitle: string;
    closeBtn: string;
    favAria: string;
    videoErrorTitle: string;
    videoErrorText: string;
  }

  /* ===== ARTICLES ===== */
  export type ArticleCategoryKey =
    | 'alerts'
    | 'proposal'
    | 'regional'
    | 'thematic'
    | 'tips'
    | 'stories';

  // 'all' sirf filter chips ke liye hai (article ki apni category 'all' nahi hoti)
  export type ArticleFilterKey = 'all' | ArticleCategoryKey;

  export type ArticleSortKey = 'newest' | 'oldest' | 'az' | 'quick';

  export interface ArticleSortOption {
    key: ArticleSortKey;
    label: string;
  }

  export interface ArticleCategory {
    key: ArticleFilterKey;
    label: string; // chip / pill ka naam
    icon: string; // bootstrap icon
    color: string; // main colour (text, button, border)
    tint: string; // halka background colour
    from: string; // gradient start (thumbnail / hero)
    to: string; // gradient end
    blurb: string; // card ke neeche chhota description (article ka apna summary na ho to)
  }

  export interface ArticleSection {
    heading: string;
    text: string;
  }

  // Static Article aur API (ArticleDetailResponse) dono isi se chalte hain
  export interface ArticleAuthor {
    id?: string;
    name: string;
    role?: string;
    bio: string; // HTML ya plain text
    image?: string;
  }

  // Article ka poora body (details page me dikhta hai)
  export interface ArticleBody {
    lead: string; // bada pehla paragraph
    keyTakeaways: string[];
    sections: ArticleSection[];
    quote: string; // pehle section ke baad ka quote
    checklist: string[]; // "Before you apply" checkboxes
  }

  export interface Article {
    id: number;
    title: string;
    category: ArticleCategoryKey;
    publishedOn: string; // YYYY-MM-DD
    readMinutes: number;
    author: ArticleAuthor;
    body: ArticleBody;
    summary?: string; // nahi diya to category ka blurb dikhega
    coverImg?: string; // real image ka url (hai to wahi dikhegi, nahi to gradient + icon)
  }

  export interface ArticleStat {
    icon: string; // bootstrap icon
    title: string; // {count} = total articles, {topics} = total topics
    sub: string;
    color: string;
    tint: string;
  }

  export interface ArticlePageText {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchAria: string;
    listTitle: string;
    sortLabel: string;
    showLabel: string;
    perPageSuffix: string;
    pageOf: string; // {p} aur {t} replace hote hain
    featuredTag: string;
    minRead: string;
    emptyText: string;
    favAria: string;
    loading: string;
    prevAria: string;
    nextAria: string;
    eyebrow: string;
    resetBtn: string;
    showingLabel: string;
    ofLabel: string;
    countSingular: string;
    countPlural: string;
  }

  export interface ArticleDetailText {
    backBtn: string;
    keyTitle: string;
    tocTitle: string;
    actionsTitle: string;
    favBtn: string;
    favBtnOn: string;
    copyBtn: string;
    printBtn: string;
    moreTitle: string;
    grantsTitle: string;
    grantsIntro: string;
    closes: string;
    checklistTitle: string;
    readyText: string; // {n} aur {total} replace hote hain
    allReady: string;
    ctaTitle: string;
    ctaText: string;
    ctaBtn: string;
    writtenBy: string;
    newer: string;
    older: string;
    atNewest: string;
    atOldest: string;
    minRead: string;
    linkCopied: string;
    copyFailed: string;
    loading: string;
    notFoundTitle: string;
    notFoundText: string;
  }

  /* ===== WEBINARS ===== */
  export type WebinarCategoryKey =
    | 'leadership'
    | 'donor'
    | 'proposal'
    | 'design'
    | 'mne'
    | 'storytelling';

  // 'all' sirf filter chips ke liye hai (webinar ki apni category 'all' nahi hoti)
  export type WebinarFilterKey = 'all' | WebinarCategoryKey;

  // Status filter (All / Upcoming / Recorded) + card ka status
  export type WebinarStatus = 'upcoming' | 'live' | 'recorded';
  export type WebinarStatusFilter = 'all' | 'upcoming' | 'recorded';

  export type WebinarSortKey = 'newest' | 'oldest' | 'az' | 'shortest';

  export interface WebinarSortOption {
    key: WebinarSortKey;
    label: string;
  }

  export interface WebinarStatusOption {
    key: WebinarStatusFilter;
    label: string;
  }

  export interface WebinarCategory {
    key: WebinarFilterKey;
    label: string; // chip / pill ka naam
    icon: string; // bootstrap icon
    color: string; // main colour (text, button, border)
    tint: string; // halka background colour
    from: string; // gradient start (thumbnail / hero)
    to: string; // gradient end
    blurb: string; // card ke neeche chhota description (webinar ka apna summary na ho to)
  }

  // Trainer / presenter
  export interface WebinarTrainer {
    name: string;
    role: string;
    bio: string[]; // har item ek paragraph
    tags: string[];
    photo?: string; // real photo ka url (nahi hai to initials dikhenge)
  }

  // Category ke hisaab se default aim / objectives / subjects (webinar ka apna na ho to ye dikhega)
  export interface WebinarCategoryContent {
    aim: string;
    objectives: string[];
    subjects: string[];
  }

  export interface Webinar {
    id: number;
    title: string;
    category: WebinarCategoryKey;
    date: string; // YYYY-MM-DD (webinar ki date)
    postedOn: string; // YYYY-MM-DD (page par kab post hua)
    minutes: number; // session ki length
    trainer: WebinarTrainer;
    summary?: string; // nahi diya to category ka blurb dikhega
    lead?: string; // details page ka bada pehla paragraph
    body?: string; // lead ke neeche ka paragraph
    aim?: string;
    objectives?: string[];
    subjects?: string[];
    videoUrl?: string; // recording ka link (YouTube / Vimeo / .mp4)
    registerUrl?: string; // upcoming webinar ka registration link
  }

  export interface WebinarStat {
    icon: string; // bootstrap icon
    title: string; // {count} = total webinars, {upcoming} = upcoming ginti
    sub: string;
    color: string;
    tint: string;
  }

  export interface WebinarPageText {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchAria: string;
    listTitle: string;
    statusAria: string;
    sortLabel: string;
    showLabel: string;
    perPageSuffix: string;
    showingLabel: string;
    ofLabel: string;
    countSingular: string;
    countPlural: string;
    pageOf: string;
    tagNext: string;
    tagFeatured: string;
    upcomingBadge: string;
    recordedBadge: string;
    liveBadge: string;
    minUnit: string;
    emptyText: string;
    loading: string;
    prevAria: string;
    nextAria: string;
  }

  export interface WebinarDetailText {
    backBtn: string;
    badgeUpcoming: string;
    badgeLive: string;
    badgeRecorded: string;
    postedLabel: string;
    online: string;
    factDate: string;
    factRecorded: string;
    factTime: string;
    factLength: string;
    factFormat: string;
    formatLive: string;
    formatRecorded: string;
    yourTime: string;
    recordedOn: string;
    minuteSession: string;
    aimTitle: string;
    objectivesTitle: string;
    subjectsTitle: string;
    trainerTitle: string;
    checklistTitle: string;
    checklist: string[];
    readyText: string; // {n} aur {total} replace hote hain
    allReady: string;
    ctaUpcomingTitle: string;
    ctaRecordedTitle: string;
    ctaRecordedSub: string;
    btnRegister: string;
    btnRegistered: string;
    btnWatch: string;
    startsIn: string;
    happeningNow: string;
    ended: string;
    days: string;
    hrs: string;
    min: string;
    sec: string;
    addCalendar: string;
    favBtn: string;
    favBtnOn: string;
    copyBtn: string;
    tocTitle: string;
    moreTitle: string;
    newer: string;
    older: string;
    atNewest: string;
    atOldest: string;
    linkCopied: string;
    copyFailed: string;
    registered: string;
    unregistered: string;
    loading: string;
    notFoundTitle: string;
    notFoundText: string;
  }

  /* ===== COURSES ===== */
  export type CourseCategoryKey = 'ai' | 'strategy' | 'partnerships' | 'csr' | 'proposal';

  // 'all' sirf filter chips ke liye hai (course ki apni category 'all' nahi hoti)
  export type CourseFilterKey = 'all' | CourseCategoryKey;

  export type CourseSortKey = 'recommended' | 'shortest' | 'longest' | 'az';

  export interface CourseSortOption {
    key: CourseSortKey;
    label: string;
  }

  export interface CourseCategory {
    key: CourseFilterKey;
    label: string; // chip / pill ka naam
    icon: string; // bootstrap icon
    color: string; // main colour (text, button, border)
    tint: string; // halka background colour
    from: string; // gradient start (cover / hero)
    to: string; // gradient end
    blurb: string; // course ka apna summary na ho to ye dikhega
  }

  export interface CourseTrainer {
    name: string;
    role: string;
    bio: string[]; // har item ek paragraph ([] = "profile jaldi aayegi" dikhega)
    tags: string[];
    photo?: string; // real photo ka url (nahi hai to initials)
    color?: string; // card par avatar ka colour (nahi diya to category ka colour)
  }

  export interface CourseLesson {
    title: string;
    format: string; // 'PDF slides', 'Video' ...
    minutes: number;
    url?: string;
  }

  export interface Course {
    id: number;
    title: string;
    category: CourseCategoryKey;
    trainer: CourseTrainer;
    minutes: number; // poore course ki length
    summary?: string; // nahi diya to category ka blurb dikhega
    outcomes?: string[]; // "What you will learn" (nahi diya to default)
    lessons?: CourseLesson[]; // nahi diya to 1 SlideShow lesson ban jaata hai
    courseUrl?: string; // real course ka link
  }

  // User ki progress (localStorage / baad me API)
  export interface CourseProgress {
    started: boolean;
    done: number[]; // complete hue lessons ke index
  }

  export interface CourseStat {
    icon: string; // bootstrap icon
    title: string; // {count} = courses, {trainers} = trainers, {hours} = total hours
    sub: string;
    color: string;
    tint: string;
  }

  export interface CoursePageText {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchAria: string;
    featuredLabel: string;
    sortLabel: string;
    showingLabel: string;
    ofLabel: string;
    countSingular: string;
    countPlural: string;
    minUnit: string;
    minutesLabel: string;
    quickBadge: string;
    startBtn: string;
    saveAria: string;
    emptyText: string;
    noCourses: string;
    loading: string;
  }

  export interface CourseDetailText {
    backBtn: string;
    quickBadge: string;
    metaTrainer: string;
    metaSelfPaced: string;
    lessonSingular: string;
    lessonPlural: string;
    minUnit: string;
    introTitle: string;
    factVideo: string;
    factStudy: string;
    factLessons: string;
    learnTitle: string;
    learnLead: string;
    lessonsTitle: string;
    lessonsHint: string;
    ctaTitle: string;
    ctaSub: string; // {min} replace hota hai
    trainerTitle: string;
    trainerRole: string;
    trainerSoon: string;
    progressTitle: string;
    progressText: string; // {n}, {total}, {unit} replace hote hain
    btnStart: string;
    btnContinue: string;
    btnReview: string;
    favBtn: string;
    favBtnOn: string;
    copyBtn: string;
    tocTitle: string;
    moreTitle: string;
    navAria: string;
    prev: string;
    next: string;
    atFirst: string;
    atLast: string;
    toastStarted: string;
    toastDone: string;
    toastSaved: string;
    toastUnsaved: string;
    linkCopied: string;
    copyFailed: string;
    loading: string;
    notFoundTitle: string;
    notFoundText: string;
  }

  /* ===== PDF VIEWER + RESOURCE DETAILS ===== */
  export interface PdfViewerText {
    pageLabel: string;
    prev: string;
    next: string;
    zoomIn: string;
    zoomOut: string;
    fitWidth: string;
    download: string;
    fullscreen: string;
    exitFullscreen: string;
    loading: string;
    errorTitle: string;
    errorText: string;
    retry: string;
    first: string;
    last: string;
    zoomLabel: string;
    fitPage: string;
    rotateCw: string;
    rotateCcw: string;
    sidebar: string;
    tools: string;
    print: string;
    preparingPrint: string;
    handTool: string;
  }

  // Sample proposal aur ebook dono details page isi se chalte hain
  export interface ResourceDetailText {
    backBtn: string;
    eyebrow: string;
    readBtn: string;
    downloadBtn: string;
    addToList: string;
    inList: string;
    favBtn: string;
    favBtnOn: string;
    copyBtn: string;
    linkCopied: string;
    copyFailed: string;
    aboutTitle: string;
    defaultAbout: string;
    topicsTitle: string;
    previewTitle: string;
    previewSub: string;
    factFile: string;
    factPages: string;
    factUpdated: string;
    factArea: string;
    notFoundTitle: string;
    notFoundText: string;
    notFoundBtn: string;
  }

  export interface DownloadRequestText {
    requestBtn: string;
    inList: string;
    viewList: string;
    limitReached: string;
    added: string;
    usedLabel: string;
    leftLabel: string;
    note: string;
    noteFull: string;
  }

  export type DropdownType =
    | 'state'
    | 'area'
    | 'county'
    | 'donorCountry'
    | 'focusCountry'
    | 'date'
    | 'funding';

  /* =====================================================
    API types
    ===================================================== */

  // State API response
  export interface StateApiItem {
    countryid: number;
    countryname: string;
  }

  export interface GetStatesResponse {
    status: number;
    message: string;
    countries: StateApiItem[];
  }

  // Area of Interest (Issues) API response
  export interface IssueApiItem {
    id: number;
    issue: string;
  }

  export interface GetIssuesResponse {
    status: number;
    message: string;
    issues: IssueApiItem[];
  }

  // ---------- Latest Grants API ----------
  export interface LatestGrantsRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    countries: DropdownItem[];
    issues: DropdownItem[];
    toDate: string | null;
    fromDate: string | null;
  }

  export interface LatestGrantApiItem {
    id: number;
    image: string;
    url: string;
    title: string;
    category: string;
    donorAgency: string;
    grantSize: string;
    posted: string; // "November 13, 2026"
    dateVal: number; // 20261113
    deadline: string; // "December 01, 2026"
  }

  export interface LatestGrantsResponse {
    message: string;
    status: number;
    grants: LatestGrantApiItem[];
    pageCount: number;
  }

  // ---------- Grant Detail (side panel) ----------
  export interface GrantDetailRequest {
    url: string;
    userIp: string;
    memberId: string;
    platform: string;
  }

  /* ===== DEADLINE FREE GRANTS API ===== */
  export interface DeadlineFreeGrantsRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    countries: DropdownItem[];
    issues: DropdownItem[];
  }

  // Is API me id aur dateVal nahi aate
  export interface DeadlineFreeGrantApiItem {
    image: string;
    url: string;
    title: string;
    category: string;
    donorAgency: string;
    grantSize: string;
    posted: string; // "November 09, 2026"
    deadline: string; // hamesha "Ongoing"
  }

  export interface DeadlineFreeGrantsResponse {
    status: number;
    message: string;
    grants: DeadlineFreeGrantApiItem[];
    pageCount: number;
  }

  /* ===== AUTH ===== */
  export interface LoginRequest {
    email: string;
    password: string;
  }

  // Login / refresh response me aane wala session data
  export interface SessionVariable {
    memberId?: string | number;
    name?: string;
    email?: string;
    plan?: string;
    country?: string;
    expiry?: string;
    planId?: string;
    platform?: string;
  }

  export interface AuthTokenResponse {
    status: number;
    message: string;
    tokenResponse?: {
      jwtToken: string;
    };
    sessionVariable?: SessionVariable;
  }

  // Login API ko jo body jaati hai (password encrypted hota hai)
  export interface LoginApiPayload {
    email: string;
    password: string; // encryptData1 se encrypt kiya hua
    RefURL: string;
    userIP: string;
  }

  /* ---------- Member cookie (login ke time save hota hai) ---------- */
  export interface MemberCookie {
    memberId: string; // encrypted key, jaise "q4kvSpcHhvH7Ldy5EfUsZA||"
    name: string;
    email: string;
    planId: string;
    platform: string;
  }

  /* ---------- Deadline Calendar ---------- */
  export interface CalendarGrantsRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    countries: { id: number | string; name: string }[];
    dateVal: string;
  }

  export type ViewMode = 'grid' | 'list' | 'calendar';
  export type CalSortKey = 'newest' | 'funding' | 'title';
  export type Urgency = 'u1' | 'u2' | 'u3';

  export interface CalSortOption {
    key: CalSortKey;
    label: string;
  }

  export interface CalViewOption {
    key: ViewMode;
    label: string;
  }

  // Filter bar ki value (API sirf ek date leti hai)
  export interface CalFilter {
    date: string; // YYYY-MM-DD
  }

  // Calendar ka ek din (day = null matlab khaali jagah)
  export interface CalCell {
    date: string;
    day: number | null;
    isToday: boolean;
  }

  // Side panel me jo dikhana hai (API response se normalize hoke aata hai)
  export interface GrantDetailView {
    title: string;
    image: string;
    intro: string;
    contentHtml: string;
    amount: string;
    type: string;
    duration: string;
    donor: string;
    focus: string;
    locationLabel: string;
    locationFull: string;
    posted: string; // ISO
    deadline: string; // ISO ('' = ongoing)
    ongoing: boolean;
    linkUrl: string;
    eligibility: string[];
  }

  /* ---------- Bookmark (Save grant) ---------- */
  export interface AddBookmarkRequest {
    memberId: number;
    bookmarkId: number; // naya save karte waqt 0
    referenceId: number; // grant ka id
    recordType: string; // "Funding opportunity"
  }

  export interface AddBookmarkResponse {
    status: number;
    message: string;
    successCode: number; // 1 = success
    result: { favoriteId: number } | null;
  }

  export interface RemoveBookmarkRequest {
    bookmarkId: number; // AddBookmark se mila favoriteId
    referenceId: number; // remove me 0
    memberId: number; // remove me 0
    recordType: string; // remove me ""
  }

  export interface RemoveBookmarkResponse {
    status: number;
    message: string;
    successCode: number; // 1 = success
  }

  export type GrantAudience = 'organization' | 'business' | 'individual';

  export interface EntitiesGrantsRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    entityType: GrantAudience;
    // Filters optional hain, sirf tab jaate hain jab user ne chune ho
    countries?: { id: number | string; name: string }[];
    issues?: { id: number | string; name: string }[];
    fromDate?: string;
    toDate?: string;
  }

  /* ---------- Sample Proposals API ---------- */
  export interface SampleProposalSearchRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    issues: { id: number | string; name: string }[];
    searchText: string;
  }

  export interface SampleProposalApiItem {
    image: string;
    url: string;
    title: string;
    donorAgency: string;
    isListed: number;
    isDownload: number;
  }

  export interface SampleProposalSearchResponse {
    status: number;
    message: string;
    sampleProposals: SampleProposalApiItem[];
    pageCount: number;
  }

  export interface MemberDownloadsRequest {
    memberId: string;
    platform: string;
    planId: string;
    proposalId: string;
  }

  export interface MemberDownloadItem {
    id: string;
    memberId: string;
    refId: string;
    isDownloaded: number;
    downloadTimeStamp: string;
    downloadType: string;
    title: string;
    platform: string;
    image: string;
    url: string;
    documentFile: string;
  }

  export interface MemberDownloadsResponse {
    status: number;
    message: string;
    memberDownloads: MemberDownloadItem[];
    note?: string;
  }

  /* ---------- Ebooks API ---------- */
  export interface EbookApiItem {
    downloadIndex: string;
    image: string;
    url: string;
    title: string;
    category: string;
    downloadLink: string;
  }

  export interface EbookSearchRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    categories: { id: number | string; name: string }[];
    searchText: string;
  }

  export interface EbookSearchResponse {
    status: number;
    message: string;
    eBooks: EbookApiItem[];
    pageCount: number;
  }

  /* ---------- ARTICLES (API) ---------- */
  export interface LatestArticlesRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    searchText: string;
  }

  export interface ArticleApiItem {
    image: string;
    url: string;
    title: string;
    intro: string;
    posted: string;
    // Ye teeno backend se aane chahiye (abhi list response me nahi hain)
    recordId?: string;
    bookmarkId?: string;
    favorite?: boolean;
  }

  export interface LatestArticlesResponse {
    status: number;
    message: string;
    articles: ArticleApiItem[];
    pageCount: number;
  }

  // Page par dikhne wala card (API item se banta hai)
  export interface ArticleCard {
    id: string; // url hi unique key hai
    slug: string; // url ka last part
    url: string;
    title: string;
    summary: string;
    coverImg: string;
    posted: string;
    readMinutes: number;
    variant: number; // thumbnail ke gol design ka variant (0-2)
    theme: ArticleCategory; // sirf colours ke liye
    recordId?: string;
    bookmarkId?: string;
  }

  export interface ArticleBookmarkAddRequest {
    memberId: string;
    recordId: string;
    recordType: string;
    timestamp: string;
  }

  export interface ArticleBookmarkAddResponse {
    status: number;
    message: string;
    bookmark?: {
      id: string;
      memberId: string;
      recordId: string;
      recordType: string;
      timestamp: string;
    };
    favorite?: boolean;
  }

  export interface ArticleBookmarkRemoveRequest {
    id: string;
  }

  export interface ArticleBookmarkRemoveResponse {
    status: number;
    message: string;
  }

  /* ---------- ARTICLE DETAIL (API) ---------- */
  export interface ArticleDetailItem {
    id: string; // recordId, bookmark isi se hota hai
    title: string;
    url: string;
    posted: string;
    posedVal?: number;
    description: string;
    status: string;
    text: string; // HTML
    categoryId: string;
    image: string;
    type: string;
    authorId: string;
  }

  export interface ArticleRecent {
    title: string;
    url: string;
  }

  export interface ArticleFavorite {
    id: string | null;
    memberId: string | null;
    recordId: string | null;
    recordType: string | null;
    timestamp: string | null;
  }

  export interface ArticleDetailResponse {
    status: number;
    message: string;
    article?: ArticleDetailItem | null;
    author?: ArticleAuthor | null;
    recentArticles?: ArticleRecent[];
    isFavorite?: boolean;
    favorite?: ArticleFavorite | null;
  }

  /* ===== Training Videos (API) ===== */
  export interface VideoApiItem {
    image: string;
    url: string;
    title: string;
    author: string;
    category: string;
    series: string;
    seriesURL: string;
    videoPlatform: string;
  }

  export interface VideoSearchRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    series: string;
    issues: { id: number | string; name: string }[];
    countries: any[];
    searchText: string;
  }

  export interface VideoSearchResponse {
    status: number;
    message: string;
    videos: VideoApiItem[];
    pageCount: number;
  }

  export interface VideoDetailAuthor {
    id: string;
    name: string;
    bio: string;
    image: string;
  }

  export interface VideoDetailAttachment {
    id: string;
    videoId: string;
    attachmentType: string;
    caption: string;
    attachmentFile: string;
    status: string;
  }

  export interface VideoDetailInfo {
    id: string;
    title: string;
    categoryId: string;
    description: string;
    url: string;
    status: string;
    thumbpic: string;
    updateTime: string;
    updateTimeVal: number;
    authorId: string;
    videoPlatform: string;
  }

  export interface VideoDetailResponse {
    status: number;
    message: string;
    video: VideoDetailInfo;
    author: VideoDetailAuthor | null;
    attachments: VideoDetailAttachment[];
    isFavorite: boolean;
    favorite: {
      id: string | null;
      memberId: string | null;
      recordId: string | null;
      recordType: string | null;
      timestamp: string | null;
    };
  }

  /* ---------- Resource bookmark (video, course, ...) ---------- */
  export interface ResourceBookmarkAddRequest {
    memberId: string;
    recordId: string;
    recordType: string; // 'Course', 'Video', 'Article' ...
    timestamp: string;
  }

  export interface ResourceBookmarkAddResponse {
    status: number;
    message: string;
    bookmark?: {
      id: string;
      memberId: string;
      recordId: string;
      recordType: string;
      timestamp: string;
    };
    favorite?: boolean;
  }

  export interface ResourceBookmarkRemoveRequest {
    id: string;
  }

  export interface ResourceBookmarkRemoveResponse {
    status: number;
    message: string;
  }

  /* ---------- Courses (API) ---------- */
  export interface CourseApiItem {
    id: string;
    title: string;
    intro: string;
    contents: string;
    landingUrl: string;
    status: string;
    image: string | null;
    studyTime: string;
    videoTime: string;
    trainerId: string;
    trainer: string;
    trainerBio: string | null;
    trainerImage: string | null;
    price: string | null;
  }

  export interface CourseSearchRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    searchText: string;
  }

  export interface CourseSearchResponse {
    status: number;
    message: string;
    courses: CourseApiItem[];
    pageCount: number;
  }

  export interface CourseListItem {
    id: string;
    slug: string;
    title: string;
    summary: string;
    image: string | null;
    trainer: string;
    minutes: number;
    quick: boolean;
    variant: number;
  }

  export interface CourseDetailResponse {
    status: number;
    message?: string;
    course?: CourseApiItem | null;
    courses?: CourseApiItem[];
    pageCount?: number;
    isFavorite?: boolean;
    favorite?: { id?: string } | null;
  }

  /* ---------- Webinars (API) ---------- */
  export interface LatestWebinarsRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    searchText: string;
  }

  export interface WebinarApiItem {
    image: string;
    url: string; // "article/fa/webinar-on-..."
    title: string;
    intro: string;
    posted: string; // "November 09, 2026"
  }

  export interface LatestWebinarsResponse {
    status: number;
    message: string;
    articles: WebinarApiItem[];
    pageCount: number;
  }

  export interface WebinarCard {
    id: string;
    slug: string;
    url: string;
    title: string;
    summary: string;
    coverImg: string;
    posted: string;
    postedTs: number;
    status: WebinarStatus;
    variant: number;
    theme: WebinarCategory;
  }

  export interface WebinarDetailItem {
    id: string;
    title: string;
    url: string;
    posted: string;
    posedVal: number;
    description: string;
    status: string;
    text: string; // HTML (date, time, aim, objectives, subjects, trainer)
    categoryId: string;
    image: string;
    type: string;
    authorId: string;
  }

  export interface WebinarDetailAuthor {
    id: string;
    name: string;
    bio: string;
    image: string;
  }

  export interface WebinarDetailRecent {
    title: string;
    url: string;
  }

  export interface WebinarDetailResponse {
    status: number;
    message: string;
    article: WebinarDetailItem | null;
    author: WebinarDetailAuthor | null;
    recentArticles: WebinarDetailRecent[];
    isFavorite: boolean;
    favorite?: { id: string | null } | null;
  }

  /* ---------- Funding Alerts (API) ---------- */
  export interface AlertStateItem {
    id: number;
    state: string;
  }

  export interface AlertIssueItem {
    id: number;
    issue: string;
  }

  // export interface AlertSaveRequest {
  //   focusIssues: AlertIssueItem[];
  //   focusStates: AlertStateItem[];
  //   memberId: string; // plain number string, jaise "36"
  //   clientIP: string;
  // }

  export interface AlertSaveRequest {
    memberId: string; // encrypted member key (cookie), jaise "q4kvSpcHhvH7Ldy5EfUsZA||"
    ClientIP: string;
    focusIssues: { id: number; issue: string }[];
    focusStates: { id: number; state: string }[];
    focusCountries?: any[]; // sirf AddAlertAreas me jata hai, abhi hamesha []
  }

  export interface AlertSaveResponse {
    status: number;
    message: string;
    successCode: number; // 1 = success
  }

  /* ===== MY ARCHIVES (API) ===== */
  export interface ArchiveApiItem {
    recordIndex: string;
    memberIndex: string;
    refIndex: string; // encrypted record id
    refType: string; // jaise "OP"
    urlRecordType: string;
    title: string;
    code: string;
    domain: string;
    url: string; // "opportunity/op/<slug>"
    image: string;
  }

  export interface GetArchivesResponse {
    status: number;
    message: string;
    archives: ArchiveApiItem[];
  }

  export type ArchiveSortKey = 'recent' | 'az' | 'za';

  export interface ArchiveSortOption {
    key: ArchiveSortKey;
    label: string;
  }

  /* ===== MY FAVORITES (API) ===== */
  export interface FavApiItem {
    id: string; // bookmark id
    memberId: string;
    recordId: string;
    recordType: string; // "Funding opportunity", "Sample Proposal", "eBook", "Article", "Training Video", "Course"
    urlRecordType: string; // "OP", "SP", "DL", "FA", "VD", "TC"
    title: string;
    code: string;
    domain: string;
    url: string;
    image: string;
  }

  export interface GetFavoritesResponse {
    status: number;
    message: string;
    favorites: FavApiItem[];
  }

  /* ===== MY INVOICES (API) ===== */
  export interface InvoiceApiItem {
    id: string;
    invoiceNumber: string;
    invoiceDate: string; // "September 11, 2024"
    invStatus: string | null; // "Paid" / "Success"
    planAmount: number;
    planDuration: number;
    planDurationUnit: string | null; // "Year"
    planExpiryDate: string | null;
    extendedExpiryDate: string | null;
    currency: string | null; // "USD" / "INR"
    netInvoiceAmount: number;
    paymentMode: string | null; // "Stripe" / "InstaMojo"
    transactionStatus: string | null; // "SUCCESS" / "Success"
  }

  export interface GetInvoicesResponse {
    status: number;
    message: string;
    invoices: InvoiceApiItem[];
  }

  /* ===== ADVANCE SEARCH (API) ===== */
  export interface GrantTypeOption {
    key: string; // API ko yahi string jayegi
    label: string;
  }

  export interface AdvanceSearchRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    filterBy: string; // '-' | 'PD' | 'DD'
    fromDate: string | null;
    toDate: string | null;
    Platform: string;
    ViewType: string;
    UserIP: string;
    SearchText: string;
    deadlineFreeGrants: boolean;
    includeExpired: boolean;
    issues: string[];
    states: string[];
    grantSizes: string[];
    grantTypes: string[];
    donors: string[];
  }

  export interface AdvanceGrantApiItem {
    id: number;
    image: string;
    url: string;
    title: string;
    category: string; // "Grant" / "Events" ... (asal me grant type)
    donorAgency: string;
    grantSize: string;
    posted: string; // "November 24, 2026"
    dateVal: number; // 20261124
    deadline: string; // "February 26, 2027" ya "Ongoing"
  }

  export interface AdvanceSearchResponse {
    status: number;
    message: string;
    successCode: number;
    item1: AdvanceGrantApiItem[];
    item2: number; // total grants (pagination ke liye)
  }

  export interface StateCountyGrantsRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    states: { id: number | string; name: string }[];
    counties: { id: number | string; name: string }[];
  }

  export interface GetUSStateCountiesResponse {
    status: number;
    message: string;
    result: { id: number; name: string }[];
  }

  /* ===== INSULAR AREAS ===== */
  export interface InsularAreaGrantsRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    areas: { id: number | string; name: string }[];
  }

  export interface GetInsularAreasResponse {
    status: number;
    message: string;
    result: { id: number; name: string }[];
  }

  /* ---------- DASHBOARD: GetUsGrantsPaging ---------- */
  export interface GrantsPagingRequest {
    pageIndex: number;
    pageSize: number;
    userIp: string;
    memberId: string;
    platform: string;
    viewType: string;
    searchText: string;
    recType: string;
  }

  export interface GrantsPagingItem {
    recIndex: number;
    category: string;
    deadline: string;
    description: string;
    donorCountry: string;
    image: string;
    lastUpdated: string;
    moduleName: string;
    recType: string;
    title: string;
    url: string;
    status: string;
  }

  export interface GrantsPagingResponse {
    status: number;
    message: string;
    successCode: number;
    result: GrantsPagingItem[];
    recordCount: number;
  }

  /* ---------- MEMBER PROFILE types ---------- */
  export interface RegisteredMember {
    memberIndex: number;
    firstName: string;
    lastName: string;
    emailAddress: string;
    address: string;
    city: string;
    stateProvince: string;
    country: string;
    zipPostalCode: string;
    phoneNumber: string;
    countryIndex: number;
    countryType: string;
    seletectedPlan: string;
    planIndex: number;
    memberStatus: string;
    expiryDate: string;
    referenceUrl: string;
    [key: string]: any;
  }

  export interface GetMemberResponse {
    status: number;
    message: string;
    successCode: number;
    registeredMember: RegisteredMember | null;
  }

  export interface UpdateMemberRequest {
    memberId: string;
    memberName: string;
    memberEmail: string;
    memberPassword: string;
    country: string;
    countryId: string;
    contactNo: string;
    state: string;
    city: string;
    address: string;
    zipCode: string;
    planId: string;
    clientTime: string;
    refURL: string;
    regMode: string;
    ipAddress: string;
  }

  export interface UpdateMemberResponse {
    status: number;
    message: string;
    successCode: number;
    result: number;
  }
  // AuthenticateMember API ka response
  interface MemberLoginResponse {
    status: number;
    message: string;
    successCode: number;
    memberSessionData: SessionVariable | null;
    jwtToken: string | null;
  }

  const CLIENT_IP = ''; // API ko clientIP chahiye, abhi khali bhej rahe hain



  export interface MemberSessionData {
    memberId: number;
    name: string;
    email: string;
    password: string | null;
    planId: number;
    plan: string;
    countryId: number;
    country: string;
    memberStatus: string;
    emailStatus: string;
    expiry: string; // ISO date
    viewType: string;
    regMode: string;
    pmtMode: string;
    platform: string;
  }

  export interface AuthenticateMemberResponse {
    status: number;
    message: string;
    successCode: number;
    memberSessionData?: MemberSessionData | null;
    jwtToken?: string;
  }

  export interface GetMemberByEmailResponse {
    status: number;
    message: string;
    member: RegisteredMember | null;
    gstDetail?: any;
  }
  /* ===== PUBLIC HOME PAGE ===== */
  export interface PublicNavLink {
    label: string;
    path: string;
  }

  export interface HomeHero {
    eyebrow: string;
    titleStart: string;
    titleAccent: string;
    text: string;
    primaryBtn: string;
    primaryLink: string;
    secondaryBtn: string;
    secondaryLink: string;
    audience: string;
  }

  export interface HomeHeroTile {
    icon: string; // bootstrap icon
    label: string;
  }

  export interface HomeHeroPanel {
    head: string;
    heading: string;
    search: string;
    tiles: HomeHeroTile[];
    line: string;
    floatTop: string;
    floatBottom: string;
    caption: string;
  }

  export interface HomeJourneyStep {
    no: string;
    title: string;
    sub: string;
  }

  export interface HomeSectionHead {
    eyebrow: string;
    title: string;
    text?: string;
  }

  export interface HomeFeature {
    key: string;
    category: 'Discover' | 'Plan' | 'Learn' | 'Organize';
    icon: string; // bootstrap icon
    title: string;
    text: string;
    points: string[]; // 3 points (card ke mini UI me bhi yahi dikhte hain)
    benefit: string;
    art: 0 | 1 | 2 | 3; // card ke upar ka background variant
  }

  export interface HomeWhyPoint {
    title: string;
    text: string;
  }

  export interface HomeWhy {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    btn: string;
    link: string;
    points: HomeWhyPoint[];
  }

  export interface HomeAudience {
    label: string; // "01 / Nonprofits"
    title: string;
    text: string;
  }

  export interface HomeStep {
    no: string;
    title: string;
    text: string;
  }

  export interface HomeMembership {
    eyebrow: string;
    title: string;
    text: string;
    btn: string;
    link: string;
    planName: string;
    price: string;
    per: string;
    planText: string;
    planBtn: string;
  }

  export interface HomeFaq {
    q: string;
    a: string;
  }

  export interface HomeCta {
    title: string;
    text: string;
    btn: string;
    link: string;
  }

  export interface PublicFooterInfo {
    brand: string;
    about: string;
    copyright: string;
    quickTitle: string;
    quickLinks: PublicNavLink[];
    contactTitle: string;
    addressLines: string[];
    supportLabel: string;
    bottom: string;
    helpLabel: string;
    supportTitle: string;
    supportText: string;
    supportEmail: string;
    supportPhone: string;
    closeBtn: string;
  }
  /* ===== PREMIUM FEATURES + PRICING (public pages) ===== */
  export interface PremiumHero {
    eyebrow: string;
    titleStart: string;
    titleAccent: string;
    text: string;
    btn: string;
    link: string;
  }

  export type PremiumTabKey = 'All' | HomeFeature['category'];

  export interface PremiumTab {
    key: PremiumTabKey;
    label: string;
  }

  export interface PremiumPageText {
    title: string;
    countText: string; // {count} = filter ke baad kitne tools
  }

  // true = tick, false = dash, string = seedha text ("Random", "Customized")
  export type PlanCell = boolean | string;

  export interface PricingPlan {
    key: string;
    name: string;
    tagline: string;
    price: string;
    per: string;
    features: string[];
    btn: string;
    link: string;
    popular?: boolean;
    ribbon?: string;
  }

  export interface PricingRow {
    feature: string;
    free: PlanCell;
    member: PlanCell;
  }

  export interface PricingHead {
    crumbHome: string;
    crumbCurrent: string;
    eyebrow: string;
    title: string;
    text: string;
  }

  export interface PricingCompareText {
    title: string;
    colFeature: string;
    colFree: string;
    colMember: string;
  }

  export interface GenerateResetTokenResponse {
    status: number;
    message: string;
    resetToken?: string;
  }

  export interface ResetPasswordRequest {
    memberId: string; // cookie wala encrypted member key, jaise "+yJ/lTcb...||"
    curPassword: string; // encrypted
    newPassword: string; // encrypted
    clientIP: string;
    clientTimeStamp: string; // ISO
  }

  export interface ResetPasswordResponse {
    status: number;
    message: string;
    memberId?: string;
  }
  export interface PaymentDetailResponse {
    status: number;
    message: string;
    updatePage?: {
      textMessage: string;
      paymentMode: string;
      redirectUrl: string;
      redirectText: string;
      learnMore: boolean;
    };
  }

  /* ===== FUNDING INSIGHTS page ===== */
  export type InsightTabKey = 'overview' | 'trends' | 'state' | 'sector' | 'donor' | 'reports';

  export interface InsightTab {
    key: InsightTabKey;
    label: string;
    icon: string;
  }

  export interface InsightPeriod {
    months: number;
    label: string;
  }

  export interface InsightSector {
    name: string; // API ke "issues" filter me yahi naam jata hai
    label: string;
    color: string;
  }

  export type InsightReportKey = 'summary' | 'trend' | 'state' | 'sector';

  export interface InsightReport {
    key: InsightReportKey;
    title: string;
    text: string;
    icon: string;
  }

  // Search filter jiski ginti (item2) chahiye. Jo field na ho = wo filter nahi
  export interface InsightQuery {
    by: 'PD' | 'DD'; // PD = posted date, DD = deadline date
    from: string; // "2026-12-16"
    to: string;
    issues?: string[];
  }

  export interface InsightGrant {
    title: string;
    donor: string;
    type: string;
    amount: string;
    deadline: string;
    url: string;
  }

  /* ===== RECENTLY VIEWED + CONTINUE WHERE YOU LEFT OFF ===== */
  export type RecentType = 'grant' | 'donor' | 'article' | 'ebook' | 'proposal' | 'webinar';

  export interface RecentItem {
    id: string;
    title: string;
    type: RecentType;
    url: string; // apni website ka path: "/grant/abc"
    viewedAt: number; // Date.now()
  }

  export interface RecentTypeInfo {
    label: string;
    icon: string;
    color: string; // styles.scss ka --acc-<color> aur --tint-<color>
  }

  export type WorkPage =
    | 'search'
    | 'latest'
    | 'states'
    | 'map'
    | 'calendar'
    | 'donors'
    | 'grant'
    | 'article'
    | 'ebook';

  // Page ki aakhri state. "state" ka shape har page ka apna hai.
  export interface WorkState {
    url: string;
    detail: string; // card ki line: "Texas +2" ya article ka naam
    note: string; // chhota note: "Page 3", "62% read"
    savedAt: number;
    state: object;
  }

  export interface WorkCard extends WorkState {
    page: WorkPage;
  }

  export interface WorkPageInfo {
    label: string;
    icon: string;
    action: 'Resume Search' | 'Continue Browsing' | 'Continue Reading';
    color: string; // styles.scss ka --acc-<color> aur --tint-<color>
    desc?: string; // card ki line. Na ho to record ka naam dikhta hai (grant, article, ebook)
  }
