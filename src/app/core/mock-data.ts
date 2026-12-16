import {
  BrandInfo,
  DropdownItem,
  FooterInfo,
  GrantCardData,
  GrantDetail,
  HelpButtonInfo,
  LatestTab,
  MenuEntry,
  PageHeading,
  Panel,
  RelatedGrant,
  ResourceData,
  ResourceType,
  SearchTypeChip,
  SortOption,
  TopbarMenuLink,
  TopbarUser,
  OverviewBlock,
  DateByOption,
  GrantSizeOption,
  MultiFilterConfig,
  SavedGrantItem,
  FavItem,
  FavCollection,
  FavKind,
  ArchivedGrantItem,
  SavedSearchSortOption,
  AlertOption,
  SavedSearchItem,
  DownloadPageText,
  DownloadItem,
  InvoicePageText,
  InvoiceItem,
  DonorItem,
  DonorPopularSearch,
  DonorFilterSection,
  DonorSortOption,
  DonorPageText,
  FundingAlertFreqOption,
  FundingAlertPickerConfig,
  FundingAlertSettings,
  FundingAlertPageText,
  AlertGrantsPageText,
  AlertGrantSortOption,
  AlertGrantFilters,
  ProfileSection,
  ProfileBadge,
  ProfileNotifOption,
  ProfileData,
  PaymentCard,
  PaymentPlanInfo,
  PaymentPageText,
  PasswordFieldConfig,
  PasswordRule,
  PasswordInfo,
  PasswordPageText,
  SampleProposalTagColor,
  SampleProposalPageText,
  SampleProposal,
  Ebook,
  EbookPageText,
  TrainingVideo,
  TrainingVideoPresenter,
  TrainingVideoPageText,
  TrainingVideoAttachment,
  TrainingVideoCategory,
  TrainingVideoSortOption,
  ArticleCategory,
  ArticleSortOption,
  ArticleStat,
  ArticlePageText,
  ArticleDetailText,
  ArticleAuthor,
  ArticleCategoryKey,
  ArticleBody,
  Article,
  Webinar,
  WebinarStatus,
  WebinarTrainer,
  WebinarCategoryKey,
  WebinarCategoryContent,
  WebinarDetailText,
  WebinarPageText,
  WebinarStat,
  WebinarCategory,
  WebinarStatusOption,
  WebinarSortOption,
  CourseSortOption,
  CourseCategory,
  CourseStat,
  CoursePageText,
  CourseDetailText,
  CourseCategoryKey,
  CourseTrainer,
  Course,
  CourseLesson,
  CourseProgress,
  PdfViewerText,
  ResourceDetailText,
  DownloadRequestText,
  GrantTypeOption,
  PublicNavLink,
  HomeHero,
  HomeHeroPanel,
  HomeJourneyStep,
  HomeSectionHead,
  HomeFeature,
  HomeWhy,
  HomeAudience,
  HomeStep,
  HomeMembership,
  HomeFaq,
  HomeCta,
  PublicFooterInfo,
  PremiumHero,
  PremiumTab,
  PremiumPageText,
  PricingPlan,
  PricingRow,
  PricingHead,
  PricingCompareText,
  InsightTab,
  InsightPeriod,
  InsightSector,
  InsightReport,
} from '../../datatype';

const toItems = (names: string[]): DropdownItem[] => names.map((n) => ({ id: n, name: n }));

/* =====================================================
   1. FILTER ka data
   ===================================================== */
export const MOCK_STATES: DropdownItem[] = toItems([
  'Alabama',
  'Alaska',
  'Arizona',
  'Arkansas',
  'California',
  'Colorado',
  'Florida',
  'Texas',
  'Utah',
  'Vermont',
  'Virginia',
  'Washington',
  'West Virginia',
  'Wisconsin',
  'Wyoming',
  'Kentucky',
]);

export const MOCK_AREAS: DropdownItem[] = toItems([
  'Agriculture Food & Nutrition',
  'Arts & Culture',
  'Biodiversity',
  'Children & Youth',
  'Community Development',
  'Education & Training',
  'Environment & Climate',
  'Health & Medicine',
  'Justice & Legal Aid',
  'Maternal Health',
  'Women & Girls',
  'Youth Development',
  'Small Business & Entrepreneurship',
]);

export const MOCK_DONORS: DropdownItem[] = toItems([
  'Sundt Foundation',
  'Health Resources & Services Administration',
  'National Science Foundation',
  'USDA National Institute of Food and Agriculture',
  'Global Fund for Women',
  'Bureau of Justice Assistance',
  'U.S. Fish & Wildlife Service',
  'Creative Leaders Arts Council',
  "Martha's Table Community Fund",
  'Wellcome Trust',
  'Bill & Melinda Gates Foundation',
  'Ford Foundation',
]);

/* =====================================================
   2. GRANTS
   ===================================================== */
export const MOCK_GRANTS: GrantCardData[] = [
  {
    id: 1,
    title: 'Submit Applications for Sundt Foundation Funds 2026',
    donor: 'Sundt Foundation',
    amount: '$5,000-$25,000',
    state: 'Alabama',
    category: 'Community Development',
    deadline: '2026-11-03',
    posted: '2026-10-29',
    type: 'Grant',
    description: 'Community development funding supporting grassroots organizations.',
    icon: 'bi-geo-alt',
    tone: 'blue',
  },
  {
    id: 2,
    title: 'Rural Health Clinic Infrastructure & Capacity Grant 2026',
    donor: 'Health Resources & Services Administration',
    amount: '$100,000-$500,000',
    state: 'Wyoming',
    category: 'Health & Medicine',
    deadline: '2026-11-03',
    posted: '2026-10-28',
    type: 'Grant',
    icon: 'bi-heart',
    tone: 'red',
  },
  {
    id: 3,
    title: 'STEM Education Access & Innovation Fund 2026',
    donor: 'National Science Foundation',
    amount: '$15,000-$250,000',
    state: 'Wisconsin',
    category: 'Education & Training',
    deadline: '2026-11-03',
    posted: '2026-10-27',
    type: 'Fellowship',
    icon: 'bi-clipboard',
    tone: 'indigo',
  },
  {
    id: 4,
    title: 'Community Food Security & Urban Agriculture Grant 2026',
    donor: 'USDA National Institute of Food and Agriculture',
    amount: '$20,000-$300,000',
    state: 'West Virginia',
    category: 'Agriculture Food & Nutrition',
    deadline: '2026-11-03',
    posted: '2026-10-27',
    type: 'Grant',
    icon: 'bi-fire',
    tone: 'gold',
  },
  {
    id: 5,
    title: "Women's Economic Empowerment Initiative Grant 2026",
    donor: 'Global Fund for Women',
    amount: '$25,000-$150,000',
    state: 'Washington',
    category: 'Women & Girls',
    deadline: '2026-11-03',
    posted: '2026-10-26',
    type: 'Grant',
    icon: 'bi-bullseye',
    tone: 'pink',
  },
  {
    id: 6,
    title: 'Second Chance Community-Based Reentry Program 2026',
    donor: 'Bureau of Justice Assistance',
    amount: '$100,000-$750,000',
    state: 'Virginia',
    category: 'Justice & Legal Aid',
    deadline: '2026-11-03',
    posted: '2026-10-26',
    type: 'Scholarship',
    icon: 'bi-bank',
    tone: 'slate',
  },
  {
    id: 7,
    title: 'FWS Cooperative Endangered Species Conservation Fund 2026',
    donor: 'U.S. Fish & Wildlife Service',
    amount: '$50,000-$500,000',
    state: 'Vermont',
    category: 'Environment & Climate',
    deadline: '2026-11-04',
    posted: '2026-10-25',
    type: 'Program',
    isNew: true,
    icon: 'bi-globe',
    tone: 'green',
  },
  {
    id: 8,
    title: 'CLAAP Award Young Talent Grant Program 2026',
    donor: 'Creative Leaders Arts Council',
    amount: '$10,000-$60,000',
    state: 'Utah',
    category: 'Arts & Culture',
    deadline: '2026-11-17',
    posted: '2026-10-24',
    type: 'Fellowship',
    icon: 'bi-star',
    tone: 'purple',
  },
  {
    id: 9,
    title: "Skills Applications for Martha's Mentoring Programs 2026",
    donor: "Martha's Table Community Fund",
    amount: 'Up to $40,000',
    state: 'Texas',
    category: 'Children & Youth',
    deadline: '2026-11-10',
    posted: '2026-10-24',
    type: 'Grant',
    icon: 'bi-mortarboard',
    tone: 'teal',
  },
  {
    id: 10,
    title: 'Amazon Biodiversity Research Program',
    donor: 'Wellcome Trust',
    amount: 'Not Available',
    state: 'Florida',
    category: 'Biodiversity',
    deadline: '2027-01-04',
    posted: '2026-10-26',
    type: 'Program',
    icon: 'bi-clipboard',
    tone: 'orange',
  },
  {
    id: 11,
    title: 'Maternal Health Innovation Grant',
    donor: 'Bill & Melinda Gates Foundation',
    amount: 'More than $1 million',
    state: 'Washington',
    category: 'Maternal Health',
    deadline: '2027-01-30',
    posted: '2026-10-27',
    type: 'Grant',
    icon: 'bi-currency-dollar',
    tone: 'blue',
  },
  {
    id: 12,
    title: 'Youth Digital Skills Fellowship',
    donor: 'Ford Foundation',
    amount: '$10,000 to $100,000',
    state: 'California',
    category: 'Youth Development',
    deadline: '2026-12-15',
    posted: '2026-10-23',
    type: 'Fellowship',
    icon: 'bi-mortarboard',
    tone: 'purple',
  },
];

/* =====================================================
   3. RESOURCES
   ===================================================== */
export const RESOURCE_TYPES: { key: ResourceType; label: string }[] = [
  { key: 'proposal', label: 'Sample Proposals' },
  { key: 'ebook', label: 'EBooks' },
  { key: 'video', label: 'Training Videos' },
  { key: 'article', label: 'Articles' },
  { key: 'course', label: 'Courses' },
];

// Resource table me button ka naam
export const RESOURCE_ACTION_LABEL: Record<ResourceType, string> = {
  proposal: 'View',
  ebook: 'View',
  video: 'Watch',
  article: 'Read',
  course: 'Start',
};

export const MOCK_RESOURCES: Record<ResourceType, ResourceData[]> = {
  proposal: [
    {
      id: 1,
      type: 'proposal',
      title: 'Clean Mobility Initiatives for Sustainable Communities',
      tone: 'green',
      icon: 'bi-tree',
      tags: ['Environment', 'Conservation'],
      fileSize: '2.3 MB',
      pages: 19,
      date: '2025-01-15',
    },
    {
      id: 2,
      type: 'proposal',
      title: 'Safe and Clean Water for Rural Communities',
      tone: 'blue',
      icon: 'bi-droplet',
      tags: ['Water & Sanitation', 'Water'],
      fileSize: '2.0 MB',
      pages: 20,
      date: '2024-12-28',
    },
    {
      id: 3,
      type: 'proposal',
      title: 'Food Security Programs for Vulnerable Populations',
      tone: 'purple',
      icon: 'bi-flower1',
      tags: ['Agriculture', 'Food Security'],
      fileSize: '2.7 MB',
      pages: 16,
      date: '2024-12-19',
    },
    {
      id: 4,
      type: 'proposal',
      title: 'Renewable Energy Projects for Community Resilience',
      tone: 'dark',
      icon: 'bi-lightning-charge',
      tags: ['Energy', 'Rural Development'],
      fileSize: '1.7 MB',
      pages: 21,
      date: '2024-12-10',
    },
  ],
  ebook: [
    {
      id: 5,
      type: 'ebook',
      title: 'The NGO Fundraising Handbook',
      tone: 'navy',
      icon: 'bi-people',
      tags: ['Community Development', 'Capacity Building'],
      fileSize: '2.3 MB',
      pages: 19,
      date: '2025-01-15',
    },
    {
      id: 6,
      type: 'ebook',
      title: 'Grant Writing Made Simple',
      tone: 'green',
      icon: 'bi-mortarboard',
      tags: ['Education', 'Inclusion'],
      fileSize: '3.0 MB',
      pages: 15,
      date: '2025-01-06',
    },
    {
      id: 7,
      type: 'ebook',
      title: 'Writing a Winning Logical Framework',
      tone: 'orange',
      icon: 'bi-people',
      tags: ['Community Development', 'Capacity Building'],
      fileSize: '2.0 MB',
      pages: 20,
      date: '2024-12-28',
    },
    {
      id: 8,
      type: 'ebook',
      title: 'Climate Funding Playbook for Nonprofits',
      tone: 'crimson',
      icon: 'bi-tree',
      tags: ['Environment', 'Conservation'],
      fileSize: '1.7 MB',
      pages: 21,
      date: '2024-12-10',
    },
  ],
  video: [
    {
      id: 9,
      type: 'video',
      title: 'Everything Feels Urgent: How Small NGO Leaders can Make Better Decisions',
      tone: 'blue',
      icon: 'bi-play',
      presenter: 'Cheryl Hooper',
      category: 'NGO Management',
      minutes: 52,
      date: '2026-10-20',
    },
    {
      id: 10,
      type: 'video',
      title: 'Donor Engagement and Relationship Building',
      tone: 'teal',
      icon: 'bi-play',
      presenter: 'Dr Christopher A. Johnson',
      category: 'Fundraising Planning and Strategies',
      minutes: 60,
      date: '2026-10-14',
    },
    {
      id: 11,
      type: 'video',
      title: '10 Proposal Mistakes That Cause Grant Rejections',
      tone: 'purple',
      icon: 'bi-play',
      presenter: "Claire O'Donnell",
      category: 'Proposal Writing',
      minutes: 50,
      date: '2026-10-05',
    },
    {
      id: 12,
      type: 'video',
      title: 'Storytelling for Greater Engagement and Donations',
      tone: 'teal',
      icon: 'bi-play',
      presenter: 'MSc. Daniel Gamboa',
      category: 'Fundraising Planning and Strategies',
      minutes: 47,
      date: '2026-10-01',
    },
  ],
  article: [
    {
      id: 13,
      type: 'article',
      title: 'Netherlands-Focused Grants: New Calls for Applications',
      tone: 'purple',
      icon: 'bi-geo-alt',
      category: 'Regional focus',
      excerpt:
        'A curated look at donors funding projects in this region, including what they prioritise and how to apply.',
      readMinutes: 6,
      date: '2026-10-17',
    },
    {
      id: 14,
      type: 'article',
      title: 'Global Grants for Climate Change Mitigation & Adaptation',
      tone: 'orange',
      icon: 'bi-flower1',
      category: 'Thematic funds',
      excerpt:
        'Explore active programmes for this theme, from small seed grants to multi-year funding.',
      readMinutes: 3,
      date: '2026-10-15',
      isFav: true,
    },
    {
      id: 15,
      type: 'article',
      title: 'How to Write a Winning Budget Narrative',
      tone: 'green',
      icon: 'bi-file-earmark-text',
      category: 'Proposal writing',
      excerpt:
        'A practical walkthrough with templates and examples to help you structure a stronger budget.',
      readMinutes: 3,
      date: '2026-10-06',
    },
    {
      id: 16,
      type: 'article',
      title: 'Startup & Business Opportunities for South Africa',
      tone: 'purple',
      icon: 'bi-geo-alt',
      category: 'Regional focus',
      excerpt:
        'A curated look at donors funding projects in this region, including what they prioritise.',
      readMinutes: 7,
      date: '2026-10-10',
    },
  ],
  course: [
    {
      id: 17,
      type: 'course',
      title:
        'Using Generative AI to Personalize Grant Applications for Global Foundation Requirements',
      tone: 'purple',
      icon: 'bi-cpu',
      category: 'AI & technology',
      excerpt:
        'Discover how generative AI can help your NGO tailor grant applications to global foundations.',
      author: 'Gopal Kumar Jain',
      minutes: 60,
    },
    {
      id: 18,
      type: 'course',
      title:
        'Zero Project History? Strategic Grant-Winning Secrets for Newly Registered Nonprofits',
      tone: 'blue',
      icon: 'bi-bullseye',
      category: 'Grant strategy',
      excerpt:
        'Learn how a newly registered NGO can build donor trust and compete for grants of every size.',
      author: 'Gopal Kumar Jain',
      minutes: 14,
      quick: true,
    },
    {
      id: 19,
      type: 'course',
      title: 'Building Corporate Partnerships for NGOs',
      tone: 'orange',
      icon: 'bi-people',
      category: 'Partnerships',
      excerpt:
        'Gain the skills to build and sustain partnerships with more than 100 corporate organisations.',
      author: 'Gopal Kumar Jain',
      minutes: 60,
    },
    {
      id: 20,
      type: 'course',
      title: 'How to Write an Effective CSR Proposal',
      tone: 'teal',
      icon: 'bi-flower1',
      category: 'CSR & ESG',
      excerpt: 'A complete guide to crafting impactful project proposals tailored to CSR funders.',
      author: 'Gopal Kumar Jain',
      minutes: 60,
    },
  ],
};

/* =====================================================
   4. TOPBAR
   ===================================================== */
export const MOCK_PAGE_NAME = 'Dashboard';
export const MOCK_NOTIFICATION_COUNT = 3;

export const MOCK_USER: TopbarUser = {
  name: 'Vinay KD',
  initials: 'VK',
  plan: 'Premium Member',
};

export const MOCK_USER_MENU_LINKS: TopbarMenuLink[] = [
  { label: 'Update Profile', path: '/update-profile' },
  { label: 'My Invoices', path: '/my-invoices' },
  { label: 'Update Payment Details', path: '/update-payment' },
  { label: 'Change Password', path: '/change-password' },
];

export const TOPBAR_HOME_PATH = '/dashboard';

/* =====================================================
   5. LEFTBAR
   ===================================================== */
export const MOCK_BRAND: BrandInfo = {
  logo: 'G',
  name: 'GrantsforUS',
  tagline: 'Funding workspace',
};

export const MOCK_HELP_BUTTON: HelpButtonInfo = {
  label: 'Need help?',
  icon: 'bi-headset',
};

// Main menu (sabse pehla panel). Naya tab add karna hai? Bas yahan ek line add kar do.
export const MOCK_MAIN_MENU: MenuEntry[] = [
  { type: 'label', label: 'Menu' },
  { type: 'link', label: 'Dashboard', key: 'dash', icon: 'bi-grid-1x2' },
  { type: 'drill', label: 'Grants', panel: 'grants', icon: 'bi-folder2' },
  // { type: 'drill', label: 'Resources', panel: 'resources', icon: 'bi-book' },
  { type: 'link', label: 'Donor Search', key: 'dnr', icon: 'bi-bank' },
  { type: 'link', label: 'Advanced Search', key: 'adv', icon: 'bi-search' },
  { type: 'drill', label: 'Alerts', panel: 'alerts', icon: 'bi-bell', badge: 3 },
  { type: 'link', label: 'Grant by States/Counties', key: 'states-counties', icon: 'bi-geo-alt' },
  { type: 'link', label: 'Grant by Insular Areas', key: 'insular-areas', icon: 'bi-flag' },

  { type: 'label', label: 'My Workspace' },
  { type: 'link', label: 'My Grants', key: 'mg', icon: 'bi-clipboard' },
  // { type: 'link', label: 'My Favorites', key: 'fav', icon: 'bi-heart' },
  // { type: 'link', label: 'My Archives', key: 'arch', icon: 'bi-archive' },
  { type: 'link', label: 'Saved Searches', key: 'ss', icon: 'bi-bookmark' },
  { type: 'link', label: 'Compare Grants', key: 'cmp', icon: 'bi-columns-gap' },
  { type: 'link', label: 'Funding Insights', key: 'fi', icon: 'bi-bar-chart' },
  // { type: 'link', label: 'Download History', key: 'dl', icon: 'bi-download' },
  { type: 'link', label: 'My Invoices', key: 'inv', icon: 'bi-file-earmark-text' },

  { type: 'label', label: 'Account' },
  { type: 'drill', label: 'Profile / Settings', panel: 'profile', icon: 'bi-gear' },
];

// Panels (Grants, Resources, Alerts, Profile)
export const MOCK_PANELS: Panel[] = [
  {
    id: 'grants',
    title: 'Grants',
    subtitle: 'Funding for every seeker',
    icon: 'bi-folder2',
    groups: [
      {
        id: 'ngos',
        label: 'Funds For NGOs',
        links: [
          { key: 'latest', label: 'Latest Grants' },
          { key: 'upcoming', label: 'Upcoming Deadline' },
          { key: 'deadline-free', label: 'Deadline-free Grants' },
          { key: 'cal', label: 'Deadline Calendar' },
          { key: 'map', label: 'Grants Map' },
          { key: 'adv', label: 'Advanced Search' },
        ],
      },
    ],
    links: [
      { key: 'org', label: 'Grants for Organizations' },
      { key: 'biz', label: 'Grants for Businesses' },
      { key: 'ind', label: 'Grants for Individuals' },
      { key: 'states-counties', label: 'Grant by States/Counties' },
      { key: 'insular-areas', label: 'Grant by Insular Areas' },
    ],
  },
  {
    id: 'resources',
    title: 'Resources',
    subtitle: 'Learn, write and prepare',
    icon: 'bi-book',
    groups: [
      {
        id: 'proposals',
        label: 'Sample Proposals',
        links: [
          { key: 'lib', label: 'Sample Proposals' },
          { key: 'dl', label: 'Your Download List' },
        ],
      },
    ],
    links: [
      { key: 'eb', label: 'EBooks' },
      { key: 'tv', label: 'Training Videos' },
      { key: 'art', label: 'Articles' },
      { key: 'web', label: 'Webinars' },
      { key: 'crs', label: 'Courses' },
    ],
  },
  {
    id: 'alerts',
    title: 'Alerts',
    subtitle: 'Stay up to date',
    icon: 'bi-bell',
    groups: [],
    links: [
      { key: 'fal', label: 'Funding Alerts' },
      { key: 'ag', label: 'Alert Grants' },
    ],
  },
  {
    id: 'profile',
    title: 'Profile / Settings',
    subtitle: 'Manage your account',
    icon: 'bi-gear',
    groups: [],
    links: [
      { key: 'prof', label: 'Update Profile' },
      { key: 'pay', label: 'Update Payment Details' },
      { key: 'pw', label: 'Change Password' },
    ],
  },
];

/* =====================================================
   6. SEARCH HERO ke type chips
   ===================================================== */
export const MOCK_SEARCH_TYPES: SearchTypeChip[] = [
  { key: 'all', label: 'All Types', icon: 'bi-grid' },
  { key: 'Grant', label: 'Grants', icon: 'bi-currency-dollar' },
  { key: 'Fellowship', label: 'Fellowships', icon: 'bi-mortarboard' },
  { key: 'Scholarship', label: 'Scholarships', icon: 'bi-book' },
  { key: 'Program', label: 'Programs', icon: 'bi-clipboard' },
];

/* =====================================================
   7. LATEST GRANTS page
   ===================================================== */
export const LATEST_PAGE: PageHeading = {
  eyebrow: 'FRESH FUNDING OPPORTUNITIES',
  title: 'Latest Grants',
  subtitle: 'Newly posted grants, fellowships and programs. Updated daily.',
};

export const LATEST_TABS: LatestTab[] = [
  { key: 'all', label: 'All latest', icon: 'bi-collection' },
  { key: 'new', label: 'New this week', icon: 'bi-stars' },
  { key: 'soon', label: 'Closing soon', icon: 'bi-alarm' },
  { key: 'federal', label: 'US federal', icon: 'bi-bank' },
  { key: 'foundation', label: 'Private foundations', icon: 'bi-bullseye' },
];

export const LATEST_SORT_OPTIONS: SortOption[] = [
  { key: 'newest', label: 'Newest first' },
  { key: 'deadline', label: 'Deadline: soonest' },
  { key: 'title', label: 'Title: A to Z' },
];

// ⚠️ Dates Oct 2026 ke hisab se hain. Aage jaake "New this week" / "Closing soon" khaali dikhe
// to ye dates aage badha dena. Real API me ye apne aap theek rahega.
export const MOCK_LATEST_GRANTS: GrantCardData[] = [
  {
    id: 101,
    title: 'Community Resilience Block Grant 2026',
    donor: 'U.S. Department of Housing and Urban Development',
    amount: '$250,000-$2 million',
    state: 'Ohio',
    category: 'Community Development',
    deadline: '2026-11-12',
    posted: '2026-10-30',
    type: 'Grant',
    source: 'federal',
    isNew: true,
    icon: 'bi-house',
    tone: 'blue',
  },
  {
    id: 102,
    title: 'Rural Broadband Access Program',
    donor: 'USDA Rural Development',
    amount: '$100,000-$1 million',
    state: 'Montana',
    category: 'Education & Training',
    deadline: '2026-12-04',
    posted: '2026-10-30',
    type: 'Program',
    source: 'federal',
    isNew: true,
    icon: 'bi-wifi',
    tone: 'indigo',
  },
  {
    id: 103,
    title: 'Early Childhood Literacy Fund',
    donor: 'Kellogg Foundation',
    amount: '$25,000-$100,000',
    state: 'Michigan',
    category: 'Children & Youth',
    deadline: '2026-11-08',
    posted: '2026-10-29',
    type: 'Grant',
    source: 'foundation',
    isNew: true,
    icon: 'bi-book',
    tone: 'teal',
  },
  {
    id: 104,
    title: 'Clean Water Infrastructure Grant',
    donor: 'Environmental Protection Agency',
    amount: '$500,000-$5 million',
    state: 'Oregon',
    category: 'Environment & Climate',
    deadline: '2026-12-18',
    posted: '2026-10-29',
    type: 'Grant',
    source: 'federal',
    isNew: true,
    icon: 'bi-droplet',
    tone: 'green',
  },
  {
    id: 105,
    title: 'Maternal Care Access Initiative',
    donor: 'Robert Wood Johnson Foundation',
    amount: '$50,000-$300,000',
    state: 'Georgia',
    category: 'Maternal Health',
    deadline: '2026-11-20',
    posted: '2026-10-28',
    type: 'Grant',
    source: 'foundation',
    isNew: true,
    icon: 'bi-heart',
    tone: 'red',
  },
  {
    id: 106,
    title: 'Veterans Employment Fellowship',
    donor: 'Department of Labor',
    amount: '$40,000-$120,000',
    state: 'Virginia',
    category: 'Community Development',
    deadline: '2026-11-05',
    posted: '2026-10-28',
    type: 'Fellowship',
    source: 'federal',
    isNew: true,
    icon: 'bi-mortarboard',
    tone: 'slate',
  },
  {
    id: 107,
    title: 'Arts in Public Spaces Award',
    donor: 'Mellon Foundation',
    amount: '$20,000-$80,000',
    state: 'New York',
    category: 'Arts & Culture',
    deadline: '2026-12-01',
    posted: '2026-10-27',
    type: 'Grant',
    source: 'foundation',
    isNew: true,
    icon: 'bi-palette',
    tone: 'purple',
  },
  {
    id: 108,
    title: 'Urban Farming Innovation Fund',
    donor: 'Kresge Foundation',
    amount: '$30,000-$150,000',
    state: 'Illinois',
    category: 'Agriculture Food & Nutrition',
    deadline: '2026-11-14',
    posted: '2026-10-26',
    type: 'Program',
    source: 'foundation',
    isNew: true,
    icon: 'bi-flower1',
    tone: 'gold',
  },
  {
    id: 109,
    title: 'Legal Aid Expansion Program',
    donor: 'Legal Services Corporation',
    amount: '$150,000-$600,000',
    state: 'Texas',
    category: 'Justice & Legal Aid',
    deadline: '2026-11-30',
    posted: '2026-10-25',
    type: 'Program',
    source: 'federal',
    isNew: true,
    icon: 'bi-bank',
    tone: 'slate',
  },
  {
    id: 110,
    title: 'Youth Mentoring Scholarship',
    donor: 'Lilly Endowment',
    amount: 'Up to $15,000',
    state: 'Indiana',
    category: 'Youth Development',
    deadline: '2027-01-15',
    posted: '2026-10-24',
    type: 'Scholarship',
    source: 'foundation',
    isNew: true,
    icon: 'bi-mortarboard',
    tone: 'purple',
  },
  {
    id: 111,
    title: 'Wildlife Corridor Conservation Grant',
    donor: 'U.S. Fish & Wildlife Service',
    amount: '$75,000-$400,000',
    state: 'Colorado',
    category: 'Biodiversity',
    deadline: '2026-12-10',
    posted: '2026-10-22',
    type: 'Grant',
    source: 'federal',
    icon: 'bi-tree',
    tone: 'green',
  },
  {
    id: 112,
    title: 'Women in STEM Fellowship',
    donor: 'National Science Foundation',
    amount: '$60,000-$180,000',
    state: 'California',
    category: 'Women & Girls',
    deadline: '2027-01-20',
    posted: '2026-10-21',
    type: 'Fellowship',
    source: 'federal',
    icon: 'bi-star',
    tone: 'pink',
  },
  {
    id: 113,
    title: 'Community Health Worker Program',
    donor: 'Health Resources & Services Administration',
    amount: '$200,000-$900,000',
    state: 'Alabama',
    category: 'Health & Medicine',
    deadline: '2026-11-06',
    posted: '2026-10-20',
    type: 'Program',
    source: 'federal',
    icon: 'bi-heart-pulse',
    tone: 'red',
  },
  {
    id: 114,
    title: 'Neighborhood Arts Education Grant',
    donor: 'Ford Foundation',
    amount: '$15,000-$60,000',
    state: 'Washington',
    category: 'Arts & Culture',
    deadline: '2026-12-22',
    posted: '2026-10-18',
    type: 'Grant',
    source: 'foundation',
    icon: 'bi-palette',
    tone: 'orange',
  },
  {
    id: 115,
    title: 'Digital Skills for Seniors',
    donor: 'AARP Foundation',
    amount: 'Not Available',
    state: 'Florida',
    category: 'Education & Training',
    deadline: '2027-02-01',
    posted: '2026-10-16',
    type: 'Program',
    source: 'foundation',
    icon: 'bi-laptop',
    tone: 'teal',
  },
  {
    id: 116,
    title: 'Disaster Recovery Capacity Grant',
    donor: 'FEMA',
    amount: 'More than $1 million',
    state: 'Louisiana',
    category: 'Community Development',
    deadline: '2027-01-08',
    posted: '2026-10-15',
    type: 'Grant',
    source: 'federal',
    icon: 'bi-shield-check',
    tone: 'indigo',
  },
];

/* =====================================================
   8. MENU => ROUTE (sidebar ka link kis page par jaye)
   Naya page banao to bas yahan ek line add kar do
   ===================================================== */
export const MENU_ROUTES: Record<string, string> = {
  dash: '/dashboard',
  latest: '/latest',
  upcoming: '/grants/upcoming-deadline',
  'deadline-free': '/grants/deadline-free',
  cal: '/grants/deadline-calendar',
  org: '/grants-org',
  biz: '/grants-biz',
  ind: '/grants-ind',
  adv: '/advanced-search',
  mg: '/my-grants',
  fav: '/my-favorites',
  arch: '/my-archives',
  ss: '/saved-searches',
  dl: '/download-list',
  lib: '/sample-proposals',
  inv: '/my-invoices',
  dnr: '/donor-search',
  fal: '/funding-alerts',
  ag: '/alert-grants',
  prof: '/update-profile',
  pay: '/update-payment',
  pw: '/change-password',
  eb: '/ebooks',
  tv: '/training-videos',
  art: '/articles',
  web: '/webinars',
  crs: '/courses',
  'states-counties': '/grants/states-counties',
  'insular-areas': '/grants/insular-areas',
  map: '/grants/map',
  cmp: '/compare',
  fi: '/funding-insights',
};

// Topbar me dikhne wala page ka naam (URL => title)
export const MOCK_PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/latest': 'Latest Grants',
  '/grants-org': 'Grants for Organizations',
  '/grants-biz': 'Grants for Businesses',
  '/grants-ind': 'Grants for Individuals',
  '/advanced-search': 'Advanced Search',
  '/my-favorites': 'My Favorites',
  '/my-grants': 'My Grants',
  '/my-archives': 'My Archives',
  '/saved-searches': 'Saved Searches',
  '/download-list': 'Your Download List',
  '/my-invoices': 'My Invoices',
  '/donor-search': 'Donor Search',
  '/funding-alerts': 'Funding Alert Settings',
  '/alert-grants': 'Alert Grants',
  '/update-profile': 'Update Profile',
  '/update-payment': 'Update Payment Details',
  '/change-password': 'Change Password',
  '/sample-proposals': 'Sample Proposals',
  '/sample-proposal': 'Sample Proposal',
  '/ebooks': 'EBooks',
  '/ebook': 'EBook',
  '/training-videos': 'Training Videos',
  '/articles': 'Articles',
  '/article': 'Article',
  '/webinars': 'Webinars',
  '/webinar': 'Webinar',
  '/courses': 'Courses',
  '/course': 'Course',
  '/grants/states-counties': 'Grants by States / Counties',
  '/grants/insular-areas': 'Grants by Insular Areas',
  '/grants/map': 'Grants Map',
  '/compare': 'Compare Grants',
  '/funding-insights': 'Funding Insights',
};

/* =====================================================
   9. BREADCRUMB (URL => Home ke baad wale tukde)
   ===================================================== */
export const MOCK_PAGE_CRUMBS: Record<string, string[]> = {
  '/dashboard': ['Dashboard'],
  '/latest': ['Find Grants', 'Latest Grants'],
  '/grants/upcoming-deadline': ['Find Grants', 'Upcoming Deadline'],
  '/grants/deadline-free': ['Find Grants', 'Deadline-free Grants'],
  '/grants/deadline-calendar': ['Find Grants', 'Deadline Calendar'],
  '/grants-org': ['Find Grants', 'Grants for Organizations'],
  '/grants-biz': ['Find Grants', 'Grants for Businesses'],
  '/grants-ind': ['Find Grants', 'Grants for Individuals'],
  '/advanced-search': ['Find Grants', 'Advanced Search'],
  '/my-grants': ['My Workspace', 'My Grants'],
  '/my-favorites': ['My Workspace', 'My Favorites'],
  '/my-archives': ['My Workspace', 'My Archives'],
  '/saved-searches': ['My Workspace', 'Saved Searches'],
  '/download-list': ['Resources', 'Sample Proposals', 'Your Download List'],
  '/my-invoices': ['My Workspace', 'My Invoices'],
  '/donor-search': ['Donor Search'],
  '/funding-alerts': ['Alerts', 'Funding Alert Settings'],
  '/alert-grants': ['Alerts', 'Alert Grants'],
  '/update-profile': ['Account', 'Update Profile'],
  '/update-payment': ['Account', 'Update Payment Details'],
  '/change-password': ['Account', 'Change Password'],
  '/sample-proposals': ['Resources', 'Sample Proposals'],
  '/sample-proposal': ['Resources', 'Sample Proposals', 'Sample Proposal'],
  '/ebooks': ['Resources', 'EBooks'],
  '/ebook': ['Resources', 'EBooks', 'EBook'],
  '/training-videos': ['Resources', 'Training Videos'],
  '/articles': ['Resources', 'Articles'],
  '/article': ['Resources', 'Articles', 'Article'],
  '/webinars': ['Resources', 'Webinars'],
  '/webinar': ['Resources', 'Webinars', 'Webinar'],
  '/courses': ['Resources', 'Courses'],
  '/course': ['Resources', 'Courses', 'Course'],
  '/grants/states-counties': ['Find Grants', 'States / Counties'],
  '/grants/insular-areas': ['Find Grants', 'Insular Areas'],
  '/grants/map': ['Find Grants', 'Grants Map'],
  '/search': ['Search Results'],
  '/compare': ['Find Grants', 'Compare Grants'],
  '/funding-insights': ['Insights'],
};

/* =====================================================
   10. FOOTER
   ===================================================== */
export const MOCK_FOOTER: FooterInfo = {
  about:
    'Your trusted platform for discovering, tracking, and managing grant opportunities across the United States.',
  social: ['in', 'x', 'fb', 'yt'],
  columns: [
    {
      title: 'Explore',
      links: [
        { label: 'Find Grants', path: '/latest' },
        { label: 'Advanced Search', path: '/advanced-search' },
        { label: 'My Grants', path: '/my-grants' },
        { label: 'Saved Searches', path: '/saved-searches' },
        { label: 'Deadline Calendar', path: '/grants/deadline-calendar' },
        { label: 'My Alerts', path: '/funding-alerts' },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Grant Writing Guide', path: '/ebooks' },
        { label: 'Application Templates', path: '/sample-proposals' },
        { label: 'Webinars & Events', path: '/webinars' },
        { label: 'Download History', path: '/download-list' },
        { label: 'FAQs' }, // abhi iska route nahi hai
        { label: 'Blog & Insights', path: '/articles' },
      ],
    },
    {
      title: 'Account',
      links: [
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Profile / Settings', path: '/update-profile' },
        { label: 'Membership Plans', path: '/pricing' },
        { label: 'Billing & Payments', path: '/update-payment' },
        { label: 'Notifications', path: '/alert-grants' },
      ],
    },
  ],
  email: 'support@fundsforngos.com',
  phone: '+1 855 866 2396',
  address: '140 Broadway, 48th Floor, New York, NY 10005, United States',
  helpLabel: 'Help Center',
  legal: ['Privacy Policy', 'Terms of Service', 'Accessibility', 'Cookie Policy'],
};
// Detail panel ki default Eligibility list (grant me alag se na ho to)
export const DEFAULT_ELIGIBILITY: string[] = [
  'Nonprofit organizations (501(c)(3) status)',
  'Community-based organizations',
  'Projects serving underserved US communities',
];

/* =====================================================
   11. UPCOMING DEADLINES page ka data
   =====================================================
   Dates "aaj" ke hisaab se apne aap banti hain (fromToday),
   isliye ye data kabhi expire nahi hoga.
   fromToday(5)  = aaj se 5 din baad
   fromToday(-3) = 3 din pehle                                  */
const fromToday = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const MOCK_UPCOMING_GRANTS: GrantCardData[] = [
  {
    id: 201,
    title: 'Emergency Housing Stabilization Fund 2026',
    donor: 'U.S. Department of Housing and Urban Development',
    amount: '$100,000-$750,000',
    state: 'Alabama',
    category: 'Community Development',
    deadline: fromToday(0), // aaj band ho raha hai
    posted: fromToday(-21),
    type: 'Grant',
    source: 'federal',
    description: 'Emergency funding to keep families in stable housing during financial crisis.',
    icon: 'bi-house',
    tone: 'blue',
  },
  {
    id: 202,
    title: 'Rural Telehealth Access Grant',
    donor: 'Health Resources & Services Administration',
    amount: '$75,000-$400,000',
    state: 'Wyoming',
    category: 'Health & Medicine',
    deadline: fromToday(1),
    posted: fromToday(-18),
    type: 'Program',
    source: 'federal',
    description: 'Expands video-visit and remote monitoring services for rural clinics.',
    icon: 'bi-heart-pulse',
    tone: 'red',
  },
  {
    id: 203,
    title: 'Youth Coding Bootcamp Fellowship',
    donor: 'Google.org',
    amount: '$20,000-$80,000',
    state: 'California',
    category: 'Education & Training',
    deadline: fromToday(3),
    posted: fromToday(-15),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Supports nonprofits teaching job-ready coding skills to young adults.',
    icon: 'bi-laptop',
    tone: 'indigo',
  },
  {
    id: 204,
    title: 'Pollinator Habitat Restoration Grant',
    donor: 'National Fish and Wildlife Foundation',
    amount: '$25,000-$200,000',
    state: 'Vermont',
    category: 'Environment & Climate',
    deadline: fromToday(5),
    posted: fromToday(-20),
    type: 'Grant',
    source: 'foundation',
    description: 'Restores meadows and native plantings that protect bees and butterflies.',
    icon: 'bi-flower1',
    tone: 'green',
  },
  {
    id: 205,
    title: 'Women Entrepreneurs Microgrant',
    donor: 'Amber Grant Foundation',
    amount: 'Up to $10,000',
    state: 'Texas',
    category: 'Women & Girls',
    deadline: fromToday(6),
    posted: fromToday(-12),
    type: 'Grant',
    source: 'foundation',
    description: 'Small grants that help women-owned ventures launch and grow.',
    icon: 'bi-bullseye',
    tone: 'pink',
  },
  {
    id: 206,
    title: 'School Meals Innovation Program',
    donor: 'USDA Food and Nutrition Service',
    amount: '$50,000-$300,000',
    state: 'Arkansas',
    category: 'Agriculture Food & Nutrition',
    deadline: fromToday(9),
    posted: fromToday(-25),
    type: 'Program',
    source: 'federal',
    description: 'Funds fresh, locally sourced meals in under-resourced school districts.',
    icon: 'bi-fire',
    tone: 'gold',
  },
  {
    id: 207,
    title: 'Public Art Murals Initiative',
    donor: 'Mellon Foundation',
    amount: '$15,000-$60,000',
    state: 'Colorado',
    category: 'Arts & Culture',
    deadline: fromToday(12),
    posted: fromToday(-10),
    type: 'Grant',
    source: 'foundation',
    description: 'Commissions community-designed murals in public spaces.',
    icon: 'bi-palette',
    tone: 'purple',
  },
  {
    id: 208,
    title: 'Family Legal Clinic Expansion',
    donor: 'Legal Services Corporation',
    amount: '$120,000-$500,000',
    state: 'Virginia',
    category: 'Justice & Legal Aid',
    deadline: fromToday(14),
    posted: fromToday(-30),
    type: 'Program',
    source: 'federal',
    description:
      'Adds free legal clinics for low-income families facing housing and custody issues.',
    icon: 'bi-bank',
    tone: 'slate',
  },
  {
    id: 209,
    title: 'After-School STEM Partnership Grant',
    donor: 'National Science Foundation',
    amount: '$30,000-$150,000',
    state: 'Washington',
    category: 'Children & Youth',
    deadline: fromToday(18),
    posted: fromToday(-9),
    type: 'Grant',
    source: 'federal',
    description: 'Builds hands-on science programs with schools and community centers.',
    icon: 'bi-clipboard',
    tone: 'teal',
  },
  {
    id: 210,
    title: 'Community Wellness Navigator Program',
    donor: 'Robert Wood Johnson Foundation',
    amount: '$60,000-$250,000',
    state: 'Florida',
    category: 'Health & Medicine',
    deadline: fromToday(22),
    posted: fromToday(-14),
    type: 'Program',
    source: 'foundation',
    description: 'Trains local navigators who connect residents to care and benefits.',
    icon: 'bi-heart',
    tone: 'red',
  },
  {
    id: 211,
    title: 'Watershed Protection Partnership',
    donor: 'Environmental Protection Agency',
    amount: '$200,000-$1 million',
    state: 'Arizona',
    category: 'Environment & Climate',
    deadline: fromToday(27),
    posted: fromToday(-8),
    type: 'Grant',
    source: 'federal',
    description: 'Protects rivers and groundwater through community-led restoration.',
    icon: 'bi-droplet',
    tone: 'green',
  },
  {
    id: 212,
    title: 'First-Generation Scholars Scholarship',
    donor: 'Lumina Foundation',
    amount: 'Up to $12,000',
    state: 'Utah',
    category: 'Education & Training',
    deadline: fromToday(35),
    posted: fromToday(-6),
    type: 'Scholarship',
    source: 'foundation',
    description: 'Tuition support for students who are first in their family to attend college.',
    icon: 'bi-mortarboard',
    tone: 'purple',
  },
  {
    id: 213,
    title: 'Neighborhood Revitalization Challenge',
    donor: 'Kresge Foundation',
    amount: '$100,000-$400,000',
    state: 'West Virginia',
    category: 'Community Development',
    deadline: fromToday(42),
    posted: fromToday(-5),
    type: 'Grant',
    source: 'foundation',
    description: 'Funds resident-led projects that renew parks, storefronts and public spaces.',
    icon: 'bi-house',
    tone: 'blue',
  },
  {
    id: 214,
    title: 'Girls in Leadership Program Award',
    donor: 'Global Fund for Women',
    amount: '$25,000-$100,000',
    state: 'Wisconsin',
    category: 'Women & Girls',
    deadline: fromToday(55),
    posted: fromToday(-4),
    type: 'Program',
    source: 'foundation',
    isNew: true,
    description: 'Leadership and mentoring programs for adolescent girls.',
    icon: 'bi-star',
    tone: 'pink',
  },
  {
    id: 215,
    title: 'Prison-to-Work Reentry Fellowship',
    donor: 'Bureau of Justice Assistance',
    amount: '$80,000-$350,000',
    state: 'Alaska',
    category: 'Justice & Legal Aid',
    deadline: fromToday(70),
    posted: fromToday(-3),
    type: 'Fellowship',
    source: 'federal',
    isNew: true,
    description: 'Job training and placement support for people returning to their communities.',
    icon: 'bi-bank',
    tone: 'orange',
  },
  {
    id: 216,
    title: 'Farm-to-School Learning Grant',
    donor: 'USDA National Institute of Food and Agriculture',
    amount: '$40,000-$220,000',
    state: 'Texas',
    category: 'Agriculture Food & Nutrition',
    deadline: fromToday(85),
    posted: fromToday(-1),
    type: 'Grant',
    source: 'federal',
    isNew: true,
    description: 'School gardens and farm visits that teach kids where food comes from.',
    icon: 'bi-flower1',
    tone: 'gold',
  },
];

export const MOCK_FREE_GRANTS: GrantCardData[] = [
  {
    id: 301,
    title: 'Rolling Small Business Resilience Grant',
    donor: 'Hello Alice',
    amount: '$5,000-$25,000',
    state: 'Texas',
    category: 'Community Development',
    deadline: '',
    posted: fromToday(-1),
    type: 'Grant',
    source: 'foundation',
    isNew: true,
    description: 'Open all year for small businesses that need working capital after a setback.',
    icon: 'bi-briefcase',
    tone: 'blue',
  },
  {
    id: 302,
    title: 'Open Call: Community Health Innovation',
    donor: 'Robert Wood Johnson Foundation',
    amount: '$25,000-$150,000',
    state: 'Florida',
    category: 'Health & Medicine',
    deadline: '',
    posted: fromToday(-2),
    type: 'Program',
    source: 'foundation',
    isNew: true,
    description: 'Ideas that improve health outcomes in neighborhoods with the greatest need.',
    icon: 'bi-heart-pulse',
    tone: 'red',
  },
  {
    id: 303,
    title: 'Rolling Environmental Stewardship Awards',
    donor: 'Patagonia Environmental Grants',
    amount: '$10,000-$50,000',
    state: 'Colorado',
    category: 'Environment & Climate',
    deadline: '',
    posted: fromToday(-3),
    type: 'Grant',
    source: 'foundation',
    description: 'Grassroots groups protecting land, water and wildlife can apply any time.',
    icon: 'bi-tree',
    tone: 'green',
  },
  {
    id: 304,
    title: 'Teacher Classroom Innovation Mini-Grants',
    donor: 'Walmart Foundation',
    amount: 'Up to $5,000',
    state: 'Arkansas',
    category: 'Education & Training',
    deadline: '',
    posted: fromToday(-5),
    type: 'Grant',
    source: 'foundation',
    description: 'Quick grants for classroom tools, books and hands-on learning projects.',
    icon: 'bi-mortarboard',
    tone: 'indigo',
  },
  {
    id: 305,
    title: 'Ongoing Arts Access Fund',
    donor: 'National Endowment for the Arts',
    amount: '$10,000-$40,000',
    state: 'Vermont',
    category: 'Arts & Culture',
    deadline: '',
    posted: fromToday(-7),
    type: 'Grant',
    source: 'federal',
    description: 'Helps small arts groups bring performances and workshops to new audiences.',
    icon: 'bi-palette',
    tone: 'purple',
  },
  {
    id: 306,
    title: 'Year-Round Food Pantry Support Grant',
    donor: 'Feeding America Partners',
    amount: '$5,000-$30,000',
    state: 'Alabama',
    category: 'Agriculture Food & Nutrition',
    deadline: '',
    posted: fromToday(-9),
    type: 'Program',
    source: 'foundation',
    description: 'Cold storage, transport and volunteer support for local food pantries.',
    icon: 'bi-fire',
    tone: 'gold',
  },
  {
    id: 307,
    title: 'Women-Led Enterprise Accelerator',
    donor: 'Global Fund for Women',
    amount: '$20,000-$100,000',
    state: 'Washington',
    category: 'Women & Girls',
    deadline: '',
    posted: fromToday(-11),
    type: 'Program',
    source: 'foundation',
    description: 'Mentoring and seed funding for enterprises led by women.',
    icon: 'bi-bullseye',
    tone: 'pink',
  },
  {
    id: 308,
    title: 'Open Legal Aid Partnership Program',
    donor: 'Open Society Foundations',
    amount: '$50,000-$250,000',
    state: 'Virginia',
    category: 'Justice & Legal Aid',
    deadline: '',
    posted: fromToday(-14),
    type: 'Grant',
    source: 'foundation',
    description: 'Partnerships that widen access to free legal help for immigrants and families.',
    icon: 'bi-bank',
    tone: 'slate',
  },
  {
    id: 309,
    title: 'Youth Leadership Scholarship (Rolling)',
    donor: 'Horatio Alger Association',
    amount: 'Up to $25,000',
    state: 'Utah',
    category: 'Youth Development',
    deadline: '',
    posted: fromToday(-17),
    type: 'Scholarship',
    source: 'foundation',
    description: 'Scholarships for students who show leadership and overcome hardship.',
    icon: 'bi-mortarboard',
    tone: 'teal',
  },
  {
    id: 310,
    title: 'Wildlife Habitat Partnership Program',
    donor: 'Natural Resources Conservation Service',
    amount: '$30,000-$300,000',
    state: 'Wyoming',
    category: 'Biodiversity',
    deadline: '',
    posted: fromToday(-20),
    type: 'Program',
    source: 'federal',
    description: 'Cost-share support for landowners protecting wildlife habitat.',
    icon: 'bi-globe',
    tone: 'green',
  },
  {
    id: 311,
    title: 'Community Arts Residency Fellowship',
    donor: 'Mellon Foundation',
    amount: '$15,000-$45,000',
    state: 'California',
    category: 'Arts & Culture',
    deadline: '',
    posted: fromToday(-24),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Places working artists inside neighborhood organizations for a year.',
    icon: 'bi-star',
    tone: 'orange',
  },
  {
    id: 312,
    title: 'Digital Inclusion Support Grant',
    donor: 'Microsoft Philanthropies',
    amount: '$20,000-$120,000',
    state: 'West Virginia',
    category: 'Education & Training',
    deadline: '',
    posted: fromToday(-28),
    type: 'Grant',
    source: 'foundation',
    description: 'Digital skills, devices and connectivity for people who are offline.',
    icon: 'bi-laptop',
    tone: 'blue',
  },
  {
    id: 313,
    title: 'Maternal Wellness Open Fund',
    donor: 'Bill & Melinda Gates Foundation',
    amount: '$75,000-$500,000',
    state: 'Arizona',
    category: 'Maternal Health',
    deadline: '',
    posted: fromToday(-33),
    type: 'Grant',
    source: 'foundation',
    description: 'Supports prenatal and postpartum care models that reach underserved mothers.',
    icon: 'bi-heart',
    tone: 'red',
  },
  {
    id: 314,
    title: 'Neighborhood Safety Mini-Grants',
    donor: 'Department of Justice',
    amount: '$5,000-$20,000',
    state: 'Wisconsin',
    category: 'Community Development',
    deadline: '',
    posted: fromToday(-38),
    type: 'Program',
    source: 'federal',
    description: 'Small awards for resident-led safety and violence-prevention projects.',
    icon: 'bi-shield-check',
    tone: 'indigo',
  },
];

// Org page ke liye dummy data (baad me Api se aayega)
const mkOrg = (g: Partial<GrantCardData>): GrantCardData => g as GrantCardData;

export const ORG_ELIGIBILITY: string[] = [
  'Registered 501(c)(3) or equivalent organization',
  'Valid EIN / UEI and active SAM.gov registration',
  'Proof of programme track record and financials',
];

// Design me sort dropdown "Most Relevant" dikhata hai (key 'newest' hi rakhi hai)
export const ORG_SORT_OPTIONS: SortOption[] = [
  { key: 'newest', label: 'Most Relevant' },
  { key: 'deadline', label: 'Deadline: soonest' },
  { key: 'title', label: 'Title: A to Z' },
];

const orgGrant = (g: Record<string, unknown>): GrantCardData => g as unknown as GrantCardData;
export const MOCK_ORG_GRANTS: GrantCardData[] = [
  orgGrant({
    id: 401,
    title: 'Nonprofit Capacity Building Grant 2026',
    donor: 'Community Foundation Network',
    amount: '$10,000-$75,000',
    state: 'Alabama',
    category: 'Community Development',
    deadline: fromToday(5),
    posted: fromToday(-2),
    type: 'Grant',
    source: 'foundation',
    description: 'Strengthens the systems, staff and governance of small nonprofits.',
    icon: 'bi-geo-alt',
    tone: 'blue',
  }),
  orgGrant({
    id: 402,
    title: 'Youth Programs Expansion Fund 2026',
    donor: "Children's Future Alliance",
    amount: '$25,000-$150,000',
    state: 'Kentucky',
    category: 'Children & Youth',
    deadline: fromToday(12),
    posted: fromToday(-3),
    type: 'Grant',
    source: 'foundation',
    description: 'Scales after-school and mentoring programs run by community organizations.',
    icon: 'bi-mortarboard',
    tone: 'green',
  }),
  orgGrant({
    id: 403,
    title: 'Community Arts Access Program 2026',
    donor: 'National Arts & Heritage Council',
    amount: '$5,000-$40,000',
    state: 'Colorado',
    category: 'Arts & Culture',
    deadline: fromToday(19),
    posted: fromToday(-4),
    type: 'Program',
    source: 'federal',
    description: 'Brings affordable arts programming to neighborhoods with limited access.',
    icon: 'bi-star',
    tone: 'purple',
  }),
  orgGrant({
    id: 404,
    title: 'Climate Resilience for Communities Grant',
    donor: 'Green Horizons Foundation',
    amount: '$50,000-$300,000',
    state: 'Vermont',
    category: 'Environment & Climate',
    deadline: fromToday(26),
    posted: fromToday(-5),
    type: 'Grant',
    source: 'foundation',
    isNew: true,
    description: 'Helps local groups prepare for floods, heat and extreme weather.',
    icon: 'bi-globe',
    tone: 'green',
  }),
  orgGrant({
    id: 405,
    title: 'Legal Aid Services Partnership 2026',
    donor: 'Office of Justice Programs',
    amount: '$100,000-$500,000',
    state: 'Virginia',
    category: 'Justice & Legal Aid',
    deadline: fromToday(33),
    posted: fromToday(-6),
    type: 'Grant',
    source: 'federal',
    description: 'Expands free legal help for low-income families and individuals.',
    icon: 'bi-bank',
    tone: 'slate',
  }),
  orgGrant({
    id: 406,
    title: "Women's Leadership Organizations Fund",
    donor: 'Global Fund for Women',
    amount: '$20,000-$120,000',
    state: 'Washington',
    category: 'Women & Girls',
    deadline: fromToday(40),
    posted: fromToday(-7),
    type: 'Grant',
    source: 'foundation',
    description: 'Backs women-led organizations building leadership and advocacy.',
    icon: 'bi-bullseye',
    tone: 'pink',
  }),
  orgGrant({
    id: 407,
    title: 'Community Food Systems Grant 2026',
    donor: 'USDA National Institute of Food and Agriculture',
    amount: '$30,000-$250,000',
    state: 'Texas',
    category: 'Agriculture Food & Nutrition',
    deadline: fromToday(47),
    posted: fromToday(-8),
    type: 'Grant',
    source: 'federal',
    description: 'Builds local food networks, gardens and distribution hubs.',
    icon: 'bi-fire',
    tone: 'gold',
  }),
  orgGrant({
    id: 408,
    title: 'Rural Health Outreach Partnership',
    donor: 'Health Resources & Services Administration',
    amount: '$75,000-$400,000',
    state: 'Wyoming',
    category: 'Health & Medicine',
    deadline: fromToday(54),
    posted: fromToday(-9),
    type: 'Program',
    source: 'federal',
    description: 'Funds outreach teams that connect rural residents to preventive care.',
    icon: 'bi-heart-pulse',
    tone: 'red',
  }),
  orgGrant({
    id: 409,
    title: 'Youth Digital Literacy Initiative',
    donor: 'Ford Foundation',
    amount: '$15,000-$90,000',
    state: 'California',
    category: 'Education & Training',
    deadline: fromToday(61),
    posted: fromToday(-10),
    type: 'Grant',
    source: 'foundation',
    description: 'Teaches digital skills to young people through community partners.',
    icon: 'bi-laptop',
    tone: 'indigo',
  }),
  orgGrant({
    id: 410,
    title: 'Environmental Justice Community Grant',
    donor: 'Environmental Protection Agency',
    amount: '$50,000-$250,000',
    state: 'Arizona',
    category: 'Environment & Climate',
    deadline: fromToday(68),
    posted: fromToday(-11),
    type: 'Grant',
    source: 'federal',
    description: 'Supports community-led projects that reduce pollution burdens.',
    icon: 'bi-tree',
    tone: 'green',
  }),
  orgGrant({
    id: 411,
    title: 'Neighborhood Housing Stability Program',
    donor: 'U.S. Department of Housing and Urban Development',
    amount: '$100,000-$600,000',
    state: 'Alabama',
    category: 'Community Development',
    deadline: fromToday(75),
    posted: fromToday(-12),
    type: 'Program',
    source: 'federal',
    description: 'Keeps families housed through counseling and emergency assistance.',
    icon: 'bi-house',
    tone: 'blue',
  }),
  orgGrant({
    id: 412,
    title: 'Maternal Health Community Partnership',
    donor: 'Robert Wood Johnson Foundation',
    amount: '$40,000-$200,000',
    state: 'Washington',
    category: 'Maternal Health',
    deadline: fromToday(82),
    posted: fromToday(-13),
    type: 'Grant',
    source: 'foundation',
    description: 'Improves prenatal and postpartum care in underserved areas.',
    icon: 'bi-heart',
    tone: 'red',
  }),
  orgGrant({
    id: 413,
    title: 'Arts in Education Access Fund',
    donor: 'Mellon Foundation',
    amount: '$20,000-$80,000',
    state: 'Colorado',
    category: 'Arts & Culture',
    deadline: fromToday(90),
    posted: fromToday(-14),
    type: 'Grant',
    source: 'foundation',
    description: 'Places teaching artists in schools and community centers.',
    icon: 'bi-palette',
    tone: 'purple',
  }),
  orgGrant({
    id: 414,
    title: 'Watershed Conservation Partnership',
    donor: 'U.S. Fish & Wildlife Service',
    amount: '$60,000-$350,000',
    state: 'Vermont',
    category: 'Biodiversity',
    deadline: fromToday(98),
    posted: fromToday(-15),
    type: 'Grant',
    source: 'federal',
    description: 'Protects rivers, wetlands and the wildlife that depends on them.',
    icon: 'bi-globe',
    tone: 'teal',
  }),
  orgGrant({
    id: 415,
    title: 'Reentry Workforce Development Grant',
    donor: 'Bureau of Justice Assistance',
    amount: '$80,000-$400,000',
    state: 'Virginia',
    category: 'Justice & Legal Aid',
    deadline: fromToday(105),
    posted: fromToday(-16),
    type: 'Program',
    source: 'federal',
    description: 'Job training and placement for people returning to their communities.',
    icon: 'bi-bank',
    tone: 'slate',
  }),
  orgGrant({
    id: 416,
    title: 'Girls STEM Mentoring Initiative',
    donor: 'National Science Foundation',
    amount: '$25,000-$150,000',
    state: 'Wisconsin',
    category: 'Women & Girls',
    deadline: fromToday(112),
    posted: fromToday(-17),
    type: 'Grant',
    source: 'federal',
    description: 'Mentoring and hands-on science programs for adolescent girls.',
    icon: 'bi-star',
    tone: 'pink',
  }),
  orgGrant({
    id: 417,
    title: 'Community Kitchen & Nutrition Fund',
    donor: 'Kresge Foundation',
    amount: '$15,000-$75,000',
    state: 'Texas',
    category: 'Agriculture Food & Nutrition',
    deadline: fromToday(120),
    posted: fromToday(-18),
    type: 'Grant',
    source: 'foundation',
    description: 'Equips community kitchens that serve fresh, affordable meals.',
    icon: 'bi-fire',
    tone: 'orange',
  }),
  orgGrant({
    id: 418,
    title: 'Faith-Based Youth Mentoring Grant',
    donor: 'Lilly Endowment',
    amount: '$10,000-$60,000',
    state: 'Utah',
    category: 'Youth Development',
    deadline: fromToday(128),
    posted: fromToday(-19),
    type: 'Grant',
    source: 'foundation',
    isNew: true,
    description: 'Supports congregations running mentoring programs for teens.',
    icon: 'bi-mortarboard',
    tone: 'teal',
  }),
  orgGrant({
    id: 419,
    title: 'Senior Wellness Programs Fund',
    donor: 'AARP Foundation',
    amount: '$20,000-$100,000',
    state: 'Florida',
    category: 'Health & Medicine',
    deadline: fromToday(135),
    posted: fromToday(-20),
    type: 'Program',
    source: 'foundation',
    description: 'Fitness, nutrition and social programs for older adults.',
    icon: 'bi-heart-pulse',
    tone: 'red',
  }),
  orgGrant({
    id: 420,
    title: 'Rural Education Capacity Grant',
    donor: 'USDA Rural Development',
    amount: '$50,000-$300,000',
    state: 'West Virginia',
    category: 'Education & Training',
    deadline: fromToday(150),
    posted: fromToday(-21),
    type: 'Grant',
    source: 'federal',
    description: 'Strengthens learning programs in small rural districts.',
    icon: 'bi-clipboard',
    tone: 'indigo',
  }),
];

export const BIZ_ELIGIBILITY: string[] = [
  'US-registered small business or startup',
  'Valid EIN and active SAM.gov registration (federal grants)',
  'Business plan and basic financial statements',
];

export const BIZ_SORT_OPTIONS: SortOption[] = [
  { key: 'newest', label: 'Most Relevant' },
  { key: 'deadline', label: 'Deadline: soonest' },
  { key: 'title', label: 'Title: A to Z' },
];

const bizGrant = (g: Record<string, unknown>): GrantCardData => g as unknown as GrantCardData;

export const MOCK_BIZ_GRANTS: GrantCardData[] = [
  bizGrant({
    id: 501,
    title: 'Small Business Innovation Research Grant 2026',
    donor: 'U.S. Small Business Administration',
    amount: '$50,000-$300,000',
    state: 'California',
    category: 'Small Business & Entrepreneurship',
    deadline: fromToday(6),
    posted: fromToday(-2),
    type: 'Grant',
    source: 'federal',
    description: 'Funds early-stage research and development by small businesses.',
    icon: 'bi-rocket-takeoff',
    tone: 'blue',
  }),
  bizGrant({
    id: 502,
    title: 'Women-Owned Business Growth Grant 2026',
    donor: 'Amber Grant Foundation',
    amount: '$10,000-$25,000',
    state: 'Texas',
    category: 'Women & Girls',
    deadline: fromToday(13),
    posted: fromToday(-3),
    type: 'Grant',
    source: 'foundation',
    description: 'Helps women-owned businesses expand operations and hire staff.',
    icon: 'bi-bullseye',
    tone: 'pink',
  }),
  bizGrant({
    id: 503,
    title: 'Rural Business Development Program',
    donor: 'USDA Rural Development',
    amount: '$20,000-$500,000',
    state: 'Wyoming',
    category: 'Small Business & Entrepreneurship',
    deadline: fromToday(20),
    posted: fromToday(-4),
    type: 'Program',
    source: 'federal',
    description: 'Supports small and emerging businesses in rural communities.',
    icon: 'bi-shop',
    tone: 'green',
  }),
  bizGrant({
    id: 504,
    title: 'Clean Energy Manufacturing Incentive',
    donor: 'U.S. Department of Energy',
    amount: '$250,000-$2 million',
    state: 'Colorado',
    category: 'Environment & Climate',
    deadline: fromToday(27),
    posted: fromToday(-5),
    type: 'Grant',
    source: 'federal',
    isNew: true,
    description: 'Backs manufacturers adopting clean and efficient production.',
    icon: 'bi-lightning-charge',
    tone: 'gold',
  }),
  bizGrant({
    id: 505,
    title: 'Main Street Small Business Resilience Fund',
    donor: 'Hello Alice',
    amount: '$5,000-$25,000',
    state: 'Alabama',
    category: 'Small Business & Entrepreneurship',
    deadline: fromToday(34),
    posted: fromToday(-6),
    type: 'Grant',
    source: 'foundation',
    description: 'Working capital for local businesses recovering from a setback.',
    icon: 'bi-briefcase',
    tone: 'indigo',
  }),
  bizGrant({
    id: 506,
    title: 'Startup Technology Accelerator Award',
    donor: 'National Science Foundation',
    amount: '$75,000-$400,000',
    state: 'Washington',
    category: 'Education & Training',
    deadline: fromToday(41),
    posted: fromToday(-7),
    type: 'Grant',
    source: 'federal',
    description: 'Moves deep-tech ideas from the lab into the market.',
    icon: 'bi-laptop',
    tone: 'purple',
  }),
  bizGrant({
    id: 507,
    title: 'Agri-Business Innovation Grant 2026',
    donor: 'USDA National Institute of Food and Agriculture',
    amount: '$30,000-$250,000',
    state: 'Arkansas',
    category: 'Agriculture Food & Nutrition',
    deadline: fromToday(48),
    posted: fromToday(-8),
    type: 'Grant',
    source: 'federal',
    description: 'Helps agri-businesses adopt new tools, packaging and processing.',
    icon: 'bi-flower1',
    tone: 'teal',
  }),
  bizGrant({
    id: 508,
    title: 'Minority-Owned Business Expansion Fund',
    donor: 'Kresge Foundation',
    amount: '$25,000-$150,000',
    state: 'Florida',
    category: 'Community Development',
    deadline: fromToday(55),
    posted: fromToday(-9),
    type: 'Program',
    source: 'foundation',
    description: 'Capital and coaching for minority-owned businesses ready to scale.',
    icon: 'bi-graph-up-arrow',
    tone: 'orange',
  }),
  bizGrant({
    id: 509,
    title: 'Digital Storefront Modernization Grant',
    donor: 'Microsoft Philanthropies',
    amount: '$10,000-$60,000',
    state: 'West Virginia',
    category: 'Education & Training',
    deadline: fromToday(62),
    posted: fromToday(-10),
    type: 'Grant',
    source: 'foundation',
    description: 'Moves small retailers online with tools, training and devices.',
    icon: 'bi-laptop',
    tone: 'blue',
  }),
  bizGrant({
    id: 510,
    title: 'Export Readiness Assistance Program',
    donor: 'U.S. Small Business Administration',
    amount: '$15,000-$100,000',
    state: 'Virginia',
    category: 'Small Business & Entrepreneurship',
    deadline: fromToday(69),
    posted: fromToday(-11),
    type: 'Program',
    source: 'federal',
    description: 'Covers costs of trade shows, translation and market research abroad.',
    icon: 'bi-globe',
    tone: 'slate',
  }),
  bizGrant({
    id: 511,
    title: 'Veteran-Owned Business Launch Grant',
    donor: 'Department of Labor',
    amount: '$20,000-$120,000',
    state: 'Utah',
    category: 'Community Development',
    deadline: fromToday(76),
    posted: fromToday(-12),
    type: 'Grant',
    source: 'federal',
    description: 'Seed funding for veterans starting a new business.',
    icon: 'bi-bank',
    tone: 'slate',
  }),
  bizGrant({
    id: 512,
    title: 'Green Packaging Innovation Fund',
    donor: 'Patagonia Environmental Grants',
    amount: '$10,000-$50,000',
    state: 'Vermont',
    category: 'Environment & Climate',
    deadline: fromToday(83),
    posted: fromToday(-13),
    type: 'Grant',
    source: 'foundation',
    description: 'Supports sustainable packaging pilots by small producers.',
    icon: 'bi-tree',
    tone: 'green',
  }),
  bizGrant({
    id: 513,
    title: 'Health-Tech Startup Seed Grant',
    donor: 'Health Resources & Services Administration',
    amount: '$50,000-$350,000',
    state: 'Wisconsin',
    category: 'Health & Medicine',
    deadline: fromToday(90),
    posted: fromToday(-14),
    type: 'Grant',
    source: 'federal',
    description: 'Early funding for startups building tools for patient care.',
    icon: 'bi-heart-pulse',
    tone: 'red',
  }),
  bizGrant({
    id: 514,
    title: 'Creative Industries Business Grant',
    donor: 'National Endowment for the Arts',
    amount: '$10,000-$45,000',
    state: 'Colorado',
    category: 'Arts & Culture',
    deadline: fromToday(97),
    posted: fromToday(-15),
    type: 'Grant',
    source: 'federal',
    description: 'Helps creative studios and makers build sustainable businesses.',
    icon: 'bi-palette',
    tone: 'purple',
  }),
  bizGrant({
    id: 515,
    title: 'Local Food Entrepreneur Fund',
    donor: 'Walmart Foundation',
    amount: '$5,000-$40,000',
    state: 'Arkansas',
    category: 'Agriculture Food & Nutrition',
    deadline: fromToday(104),
    posted: fromToday(-16),
    type: 'Grant',
    source: 'foundation',
    description: 'Supports food makers and local producers to reach new markets.',
    icon: 'bi-fire',
    tone: 'gold',
  }),
  bizGrant({
    id: 516,
    title: 'Youth Entrepreneurship Challenge',
    donor: 'Ford Foundation',
    amount: '$10,000-$75,000',
    state: 'California',
    category: 'Youth Development',
    deadline: fromToday(111),
    posted: fromToday(-17),
    type: 'Program',
    source: 'foundation',
    isNew: true,
    description: 'Seed money for young founders under 25 with a working prototype.',
    icon: 'bi-star',
    tone: 'teal',
  }),
  bizGrant({
    id: 517,
    title: 'Workforce Training Partnership for Employers',
    donor: 'Department of Labor',
    amount: '$40,000-$300,000',
    state: 'Arizona',
    category: 'Education & Training',
    deadline: fromToday(118),
    posted: fromToday(-18),
    type: 'Grant',
    source: 'federal',
    description: 'Employers co-fund on-the-job training for new hires.',
    icon: 'bi-mortarboard',
    tone: 'indigo',
  }),
  bizGrant({
    id: 518,
    title: 'Disaster Recovery Business Relief Grant',
    donor: 'FEMA',
    amount: '$25,000-$250,000',
    state: 'Alabama',
    category: 'Community Development',
    deadline: fromToday(126),
    posted: fromToday(-19),
    type: 'Grant',
    source: 'federal',
    description: 'Helps businesses rebuild after floods, storms and fires.',
    icon: 'bi-shield-check',
    tone: 'orange',
  }),
  bizGrant({
    id: 519,
    title: 'Social Enterprise Impact Fund',
    donor: 'Bill & Melinda Gates Foundation',
    amount: '$75,000-$500,000',
    state: 'Washington',
    category: 'Maternal Health',
    deadline: fromToday(135),
    posted: fromToday(-20),
    type: 'Grant',
    source: 'foundation',
    description: 'Funds businesses whose products improve health outcomes.',
    icon: 'bi-currency-dollar',
    tone: 'blue',
  }),
  bizGrant({
    id: 520,
    title: 'Main Street Revitalization Business Grant',
    donor: 'U.S. Department of Housing and Urban Development',
    amount: '$50,000-$400,000',
    state: 'Wisconsin',
    category: 'Community Development',
    deadline: fromToday(150),
    posted: fromToday(-21),
    type: 'Program',
    source: 'federal',
    description: 'Storefront upgrades and shared spaces for downtown businesses.',
    icon: 'bi-house',
    tone: 'navy',
  }),
];
/* =====================================================
   16. GRANTS FOR INDIVIDUALS page ka data
   =====================================================
   Dates fromToday(...) se bani hain, isliye kabhi expire nahi hongi.
   State / category wahi hain jo MOCK_STATES / MOCK_AREAS me hain.   */
export const IND_ELIGIBILITY: string[] = [
  'US citizen, permanent resident or eligible non-citizen',
  'Government-issued ID and proof of residency',
  'Proof of enrolment, income or project plan (as required)',
];

export const IND_SORT_OPTIONS: SortOption[] = [
  { key: 'newest', label: 'Most Relevant' },
  { key: 'deadline', label: 'Deadline: soonest' },
  { key: 'title', label: 'Title: A to Z' },
];

const indGrant = (g: Record<string, unknown>): GrantCardData => g as unknown as GrantCardData;

export const MOCK_IND_GRANTS: GrantCardData[] = [
  indGrant({
    id: 601,
    title: 'Undergraduate STEM Scholarship 2026',
    donor: 'National Science Foundation',
    amount: '$5,000-$20,000',
    state: 'California',
    category: 'Education & Training',
    deadline: fromToday(6),
    posted: fromToday(-2),
    type: 'Scholarship',
    source: 'federal',
    description:
      'Supports undergraduates pursuing degrees in science, technology, engineering and math.',
    icon: 'bi-mortarboard',
    tone: 'blue',
  }),
  indGrant({
    id: 602,
    title: 'Emerging Artist Fellowship 2026',
    donor: 'Mellon Foundation',
    amount: '$10,000-$30,000',
    state: 'Colorado',
    category: 'Arts & Culture',
    deadline: fromToday(13),
    posted: fromToday(-3),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Funds early-career artists to develop and present new work.',
    icon: 'bi-palette',
    tone: 'purple',
  }),
  indGrant({
    id: 603,
    title: 'Veteran Education Assistance Grant',
    donor: 'Department of Labor',
    amount: '$3,000-$15,000',
    state: 'Virginia',
    category: 'Education & Training',
    deadline: fromToday(20),
    posted: fromToday(-4),
    type: 'Grant',
    source: 'federal',
    description: 'Helps veterans cover tuition, books and job-training costs.',
    icon: 'bi-bank',
    tone: 'slate',
  }),
  indGrant({
    id: 604,
    title: 'Early Career Researcher Award',
    donor: 'National Science Foundation',
    amount: '$20,000-$60,000',
    state: 'Wisconsin',
    category: 'Education & Training',
    deadline: fromToday(27),
    posted: fromToday(-5),
    type: 'Fellowship',
    source: 'federal',
    isNew: true,
    description: 'Supports independent research by early-career scholars.',
    icon: 'bi-clipboard',
    tone: 'indigo',
  }),
  indGrant({
    id: 605,
    title: 'First-Generation Scholars Scholarship',
    donor: 'Lumina Foundation',
    amount: 'Up to $12,000',
    state: 'Utah',
    category: 'Education & Training',
    deadline: fromToday(34),
    posted: fromToday(-6),
    type: 'Scholarship',
    source: 'foundation',
    description: 'Tuition support for students who are first in their family to attend college.',
    icon: 'bi-mortarboard',
    tone: 'teal',
  }),
  indGrant({
    id: 606,
    title: "Women's Leadership Fellowship",
    donor: 'Global Fund for Women',
    amount: '$15,000-$50,000',
    state: 'Washington',
    category: 'Women & Girls',
    deadline: fromToday(41),
    posted: fromToday(-7),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Supports women leaders developing community and advocacy projects.',
    icon: 'bi-bullseye',
    tone: 'pink',
  }),
  indGrant({
    id: 607,
    title: 'Youth Leadership Scholarship',
    donor: 'Horatio Alger Association',
    amount: 'Up to $25,000',
    state: 'Texas',
    category: 'Youth Development',
    deadline: fromToday(48),
    posted: fromToday(-8),
    type: 'Scholarship',
    source: 'foundation',
    description: 'For students who show leadership and have overcome hardship.',
    icon: 'bi-star',
    tone: 'orange',
  }),
  indGrant({
    id: 608,
    title: 'Rural Health Careers Scholarship',
    donor: 'Health Resources & Services Administration',
    amount: '$8,000-$30,000',
    state: 'Wyoming',
    category: 'Health & Medicine',
    deadline: fromToday(55),
    posted: fromToday(-9),
    type: 'Scholarship',
    source: 'federal',
    description: 'Supports students training for health careers in rural communities.',
    icon: 'bi-heart-pulse',
    tone: 'red',
  }),
  indGrant({
    id: 609,
    title: 'Individual Artist Project Grant',
    donor: 'National Endowment for the Arts',
    amount: '$5,000-$25,000',
    state: 'Vermont',
    category: 'Arts & Culture',
    deadline: fromToday(62),
    posted: fromToday(-10),
    type: 'Grant',
    source: 'federal',
    description: 'Funds a specific creative project by an individual artist.',
    icon: 'bi-palette',
    tone: 'purple',
  }),
  indGrant({
    id: 610,
    title: 'Single Parent Education Grant',
    donor: 'Kresge Foundation',
    amount: '$2,000-$10,000',
    state: 'Florida',
    category: 'Education & Training',
    deadline: fromToday(69),
    posted: fromToday(-11),
    type: 'Grant',
    source: 'foundation',
    description: 'Helps single parents pay for school, childcare and transport.',
    icon: 'bi-book',
    tone: 'blue',
  }),
  indGrant({
    id: 611,
    title: 'Environmental Leaders Fellowship',
    donor: 'Patagonia Environmental Grants',
    amount: '$10,000-$40,000',
    state: 'Vermont',
    category: 'Environment & Climate',
    deadline: fromToday(76),
    posted: fromToday(-12),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Backs individuals leading conservation and climate action.',
    icon: 'bi-tree',
    tone: 'green',
  }),
  indGrant({
    id: 612,
    title: 'Digital Skills Training Grant',
    donor: 'Microsoft Philanthropies',
    amount: '$1,500-$8,000',
    state: 'West Virginia',
    category: 'Education & Training',
    deadline: fromToday(83),
    posted: fromToday(-13),
    type: 'Grant',
    source: 'foundation',
    description: 'Covers courses, devices and certification for job seekers.',
    icon: 'bi-laptop',
    tone: 'indigo',
  }),
  indGrant({
    id: 613,
    title: 'Journalism Investigative Fellowship',
    donor: 'Ford Foundation',
    amount: '$25,000-$75,000',
    state: 'California',
    category: 'Justice & Legal Aid',
    deadline: fromToday(90),
    posted: fromToday(-14),
    type: 'Fellowship',
    source: 'foundation',
    isNew: true,
    description: 'Supports independent reporters on public-interest investigations.',
    icon: 'bi-globe',
    tone: 'slate',
  }),
  indGrant({
    id: 614,
    title: 'Maternal Health Research Fellowship',
    donor: 'Bill & Melinda Gates Foundation',
    amount: '$30,000-$90,000',
    state: 'Washington',
    category: 'Maternal Health',
    deadline: fromToday(97),
    posted: fromToday(-15),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Funds researchers working to improve maternal and newborn care.',
    icon: 'bi-heart',
    tone: 'red',
  }),
  indGrant({
    id: 615,
    title: 'Agriculture Graduate Scholarship',
    donor: 'USDA National Institute of Food and Agriculture',
    amount: '$10,000-$35,000',
    state: 'Arkansas',
    category: 'Agriculture Food & Nutrition',
    deadline: fromToday(104),
    posted: fromToday(-16),
    type: 'Scholarship',
    source: 'federal',
    description: 'Graduate funding for students in agriculture and food science.',
    icon: 'bi-flower1',
    tone: 'gold',
  }),
  indGrant({
    id: 616,
    title: 'Emergency Housing Assistance Grant',
    donor: 'U.S. Department of Housing and Urban Development',
    amount: '$1,000-$6,000',
    state: 'Alabama',
    category: 'Community Development',
    deadline: fromToday(111),
    posted: fromToday(-17),
    type: 'Grant',
    source: 'federal',
    description: 'One-time help for individuals at risk of losing their housing.',
    icon: 'bi-house',
    tone: 'navy',
  }),
  indGrant({
    id: 617,
    title: 'Biodiversity Field Research Grant',
    donor: 'U.S. Fish & Wildlife Service',
    amount: '$5,000-$30,000',
    state: 'Arizona',
    category: 'Biodiversity',
    deadline: fromToday(118),
    posted: fromToday(-18),
    type: 'Grant',
    source: 'federal',
    description: 'Supports field research on habitats and endangered species.',
    icon: 'bi-globe',
    tone: 'teal',
  }),
  indGrant({
    id: 618,
    title: 'Community Storytellers Fellowship',
    donor: 'Mellon Foundation',
    amount: '$12,000-$40,000',
    state: 'Colorado',
    category: 'Arts & Culture',
    deadline: fromToday(126),
    posted: fromToday(-19),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Funds writers and filmmakers documenting local community stories.',
    icon: 'bi-star',
    tone: 'purple',
  }),
  indGrant({
    id: 619,
    title: 'Adult Learners Scholarship',
    donor: 'Walmart Foundation',
    amount: '$2,500-$10,000',
    state: 'Arkansas',
    category: 'Education & Training',
    deadline: fromToday(135),
    posted: fromToday(-20),
    type: 'Scholarship',
    source: 'foundation',
    description: 'Helps adults return to school to finish a degree or certificate.',
    icon: 'bi-mortarboard',
    tone: 'orange',
  }),
  indGrant({
    id: 620,
    title: 'Youth Digital Skills Fellowship',
    donor: 'Ford Foundation',
    amount: '$10,000-$100,000',
    state: 'Wisconsin',
    category: 'Youth Development',
    deadline: fromToday(150),
    posted: fromToday(-21),
    type: 'Fellowship',
    source: 'foundation',
    description: 'Supports young people building digital and entrepreneurial skills.',
    icon: 'bi-laptop',
    tone: 'blue',
  }),
];
/* =====================================================
   17. GRANT DETAILS page ka data
   =====================================================
   Yamaha wala grant design jaisa fixed hai.
   Baaki saari grants (Latest / Org / Biz / Ind...) ki detail
   neeche getGrantDetail() apne aap bana deta hai.              */

// Saari list pages ki grants ek jagah (details dhundhne ke liye)

// Baad me Api se aayega: this.api.getGrantDetail(id)

export const hasGrantDetail = (id: string): boolean => getGrantDetail(id) !== null;

/* =====================================================
   17. GRANT DETAILS page ka data
   =====================================================
   Yamaha aur NHLBI grants fixed (design jaisi) hain.
   Baaki saari grants ki detail getGrantDetail() apne aap bana deta hai. */

// ----- Overview likhne ke chhote helpers -----
const para = (text: string): OverviewBlock => ({ type: 'p', text });
const head = (text: string): OverviewBlock => ({ type: 'h', text });
const sub = (text: string): OverviewBlock => ({ type: 'sub', text });
const bullets = (items: string[]): OverviewBlock => ({ type: 'ul', items });
const moreLink = (text: string, name: string, url: string, after = '.'): OverviewBlock => ({
  type: 'link',
  text,
  name,
  url,
  after,
});

const fmtDate = (iso: string): string =>
  iso
    ? new Date(iso).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '';

const rel = (
  id: string,
  title: string,
  label: string,
  icon: string,
  tone: string,
  posted: string,
): RelatedGrant => ({ id, title, label, icon, tone, posted });

export const MOCK_GRANT_DETAILS: GrantDetail[] = [
  /* ---------- 1) YAMAHA ---------- */
  {
    id: 'yamaha-outdoor-access-2026',
    title: 'Submit Applications for Yamaha Outdoor Access Initiative 2026',
    shortTitle: 'Yamaha Outdoor Access Initiative 2026',
    intro:
      'Applications are now being accepted for the Yamaha Outdoor Access Initiative. This program supports projects that promote safe, responsible use of OHVs, educate the public on proper recreational use and sustainable practices, and expand access to public lands and wildlife conservation efforts.',
    posted: '2026-10-18',
    deadline: '2026-12-27',
    grantSize: 'Not Available',
    duration: 'Not Mentioned',
    donor: 'Yamaha',
    category: 'Grant',
    overview: [
      para(
        "Applications are now being accepted for the Yamaha Outdoor Access Initiative 2026. The Initiative's mission is to promote safe, responsible use of OHVs, educate the public on proper recreational use and sustainable practices, and expand access to public lands.",
      ),
      para('The following are examples of appropriate projects for a Yamaha Outdoor Access Grant:'),
      bullets([
        'Trail development, restoration and/or maintenance (e.g. renting equipment, purchasing tools and safety gear).',
        'Trail signage (e.g. purchasing signs, equipment, installation, tools, etc.).',
        'Stage area renovation/facilities (e.g. renting equipment, purchasing materials, hiring contractors, etc.).',
        'Protecting environmentally sensitive OHV use (fencing, protecting, and printing, etc.).',
        'Adopt-a-Trail (renting equipment, purchasing tools and safety gear, volunteer coordination, etc.).',
        'Trail mapping/data production (GPS equipment purchase, data production and printing, etc.).',
        'Safety and Education (educational materials, renting equipment, safety gear, events, etc.).',
        'Wildlife and habitat maintenance and management.',
        'Land management projects that increase the diversity of uses of land for recreational activities.',
        'Establishing, increasing and/or maintaining access to land for outdoor recreation (limited to motorized recreation).',
      ]),
      head('Eligibility Criteria'),
      sub('Nonprofit Organizations'),
      bullets([
        'Nonprofits with 501(c)(3) IRS status',
        'Riding clubs and OHV user associations',
        'Faith-based or community-based organizations',
      ]),
      sub('Government and Tribal Entities'),
      bullets([
        'State, county and city governments',
        'Federal land management agencies',
        'Indian/Native American Tribal Governments (Federally Recognized)',
      ]),
      head('How to Apply'),
      bullets([
        'Review the full grant guidelines on the official website.',
        'Prepare a project summary, a detailed budget and a timeline.',
        'Attach letters of support from land managers or partner groups.',
        'Submit the online application before the deadline.',
      ]),
      head('Key Dates'),
      bullets(['Posted: October 18, 2026', 'Application deadline: December 27, 2026']),
      head('Contact'),
      para(
        'For questions about eligibility or the application, please reach out through the official website.',
      ),
      moreLink('For more information, visit ', 'Yamaha', 'https://www.yamaha-motor.com'),
    ],
    focusAreas: [
      'Education',
      'Animals & Wildlife',
      'Public Recreation',
      'Community Development',
      'Land Conservation',
      'Environment',
    ],
    counties: ['All Counties'],
    states: ['All State(s)'],
    websiteUrl: 'https://www.yamaha-motor.com',
    relatedState: [
      rel(
        'rs1',
        'Request for Applications for Direct Services Grants',
        'Direct Services',
        'bi-geo-alt',
        'blue',
        '2026-10-27',
      ),
      rel(
        'rs2',
        'Call for Proposals for Farming Community Grants',
        'Community',
        'bi-bullseye',
        'teal',
        '2026-10-24',
      ),
      rel(
        'rs3',
        '2026 Flood Rebuilding Grant Program (Texas)',
        'Texas',
        'bi-fire',
        'purple',
        '2026-10-30',
      ),
      rel(
        'rs4',
        'Columbia Wetlands & Mount Pleasant Public Trust Grant',
        'Public Trust',
        'bi-globe',
        'orange',
        '2026-10-21',
      ),
      rel(
        'rs5',
        'Rural Water Systems Improvement Fund',
        'Water',
        'bi-droplet',
        'blue',
        '2026-10-20',
      ),
      rel(
        'rs6',
        'Statewide Trail Safety Education Grant',
        'Safety',
        'bi-shield-check',
        'green',
        '2026-10-19',
      ),
      rel('rs7', 'Community Park Renewal Program', 'Parks', 'bi-tree', 'teal', '2026-10-17'),
      rel('rs8', 'Heritage Land Access Partnership', 'Heritage', 'bi-bank', 'slate', '2026-10-15'),
    ],
    relatedThematic: [
      rel(
        'rt1',
        'Applications open for Heritage Fund 2026',
        'Environment',
        'bi-globe',
        'teal',
        '2026-10-29',
      ),
      rel(
        'rt2',
        'Call for Proposals for Farming Community Grants',
        'Community Development',
        'bi-bullseye',
        'purple',
        '2026-10-24',
      ),
      rel(
        'rt3',
        'Submit Applications for Community Microgrant',
        'Outdoor Recreation',
        'bi-fire',
        'orange',
        '2026-11-01',
      ),
      rel(
        'rt4',
        'Call for Applications for OYD Partnerships Grant',
        'Wildlife & Habitat',
        'bi-heart',
        'green',
        '2026-10-26',
      ),
      rel(
        'rt5',
        'Youth Outdoor Education Initiative',
        'Education',
        'bi-mortarboard',
        'indigo',
        '2026-10-23',
      ),
      rel(
        'rt6',
        'Public Lands Stewardship Award',
        'Conservation',
        'bi-tree',
        'green',
        '2026-10-22',
      ),
      rel('rt7', 'Recreation Access for All Grant', 'Recreation', 'bi-star', 'pink', '2026-10-18'),
      rel('rt8', 'River Corridor Restoration Fund', 'Rivers', 'bi-droplet', 'blue', '2026-10-16'),
    ],
  },

  /* ---------- 2) NHLBI CAREER TRANSITION AWARD (K22) ---------- */
  {
    id: 'nhlbi-career-transition-k22',
    title:
      'NHLBI Career Transition Award (K22) for Intramural Postdoctoral Fellows and Research Trainees',
    shortTitle: 'NHLBI Career Transition Award (K22)',
    intro:
      'The National Heart, Lung, and Blood Institute (NHLBI) is seeking applications for its Career Transition Award (K22), helping intramural postdoctoral fellows and research trainees move their research programs to extramural institutions as junior investigators.',
    posted: '2026-10-12',
    deadline: '2027-01-15',
    grantSize: 'Not Available',
    duration: '2 Years',
    donor: 'National Institutes of Health (NIH)',
    category: 'Fellowship',
    overview: [
      para(
        'The National Heart, Lung, and Blood Institute (NHLBI) is seeking applications for its NHLBI Career Transition Award (K22) for Intramural Postdoctoral Fellows and Research Trainees.',
      ),
      para(
        "The purpose of the NHLBI Career Transition Award (K22) program is to provide highly qualified postdoctoral fellows and other doctoral level researchers currently in training in the NHLBI Division of Intramural Research with the opportunity to transition their research programs to extramural institutions as junior investigators. To achieve these objectives, the award supports two phases of research: a mentored intramural phase (up to two years) and an extramural phase (three years), for a total of five years of combined support. Transition from the intramural phase to the extramural phase is not automatic. Approval of the transition is based on the success of the awardee's research program, as determined by an NHLBI progress review, which includes an evaluation of a research plan to be carried out at the extramural institution.",
      ),
      para(
        'This Notice of Funding Opportunity (NOFO) is designed for candidates proposing research that does not involve leading an independent clinical trial, a clinical trial feasibility study, or an ancillary study to a clinical trial. Applicants are permitted to propose research experience in a clinical trial led by a mentor or co-mentor.',
      ),
      head('NHLBI Division of Intramural Research'),
      para(
        'The NHLBI Division of Intramural Research conducts clinical research on the normal and pathophysiological functioning of the cardiac, pulmonary, blood, and endocrine systems, and basic research on normal and abnormal cellular behavior at the molecular level. The research activities of the laboratories and branches range from structural organic chemistry to cardiology.',
      ),
      head('Major Areas of Interest Include'),
      para(
        'Hematopoietic stem cell biology and bone marrow transplantation; transplantation immunotherapy; the molecular basis of alveolar diseases of the lung and the design of new therapeutic molecules; biological bases of motor and genetic therapy; lipoprotein dysfunction and the atherogenic process; cellular and molecular events underlying ischemic heart disease and myocardial hypertrophy; biochemical events associated with aging and certain pathologic processes; molecular mechanisms of amyloid formation; psychosocial and environmental determinants of obesity-related cardiovascular risk; molecular and cellular processes for the convention of metabolic energy; mechanisms of cardiac development; and molecular imaging through ultrasound and magnetic resonance imaging.',
      ),
      head('Project Period'),
      para('2 years'),
      head('Eligibility Criteria'),
      sub('Higher Education Institutions'),
      bullets([
        'Public/State Controlled Institutions of Higher Education',
        'Private Institutions of Higher Education',
      ]),
      para(
        'The following types of Higher Education Institutions are always encouraged to apply for NIH support as Public or Private Institutions of Higher Education:',
      ),
      bullets([
        'Hispanic-serving Institutions',
        'Historically Black Colleges and Universities (HBCUs)',
        'Tribally Controlled Colleges and Universities (TCCUs)',
        'Alaska Native and Native Hawaiian Serving Institutions',
        'Asian American Native American Pacific Islander Serving Institutions (AANAPISIs)',
      ]),
      sub('Nonprofits Other Than Institutions of Higher Education'),
      bullets([
        'Nonprofits with 501(c)(3) IRS Status (Other than Institutions of Higher Education)',
        'Nonprofits without 501(c)(3) IRS Status (Other than Institutions of Higher Education)',
      ]),
      sub('For-Profit Organizations'),
      bullets(['Small Businesses', 'For-Profit Organizations (Other than Small Businesses)']),
      sub('Local Governments'),
      bullets([
        'State Governments',
        'County Governments',
        'City or Township Governments',
        'Special District Governments',
        'Indian/Native American Tribal Governments (Federally Recognized)',
        'Indian/Native American Tribal Governments (Other than Federally Recognized)',
      ]),
      sub('Federal Governments'),
      bullets(['Eligible Agencies of the Federal Government', 'U.S. Territory or Possession']),
      sub('Other'),
      bullets([
        'Independent School Districts',
        'Public Housing Authorities/Indian Housing Authorities',
        'Native American Tribal Organizations (other than Federally recognized tribal governments)',
        'Faith-based or Community-based Organizations',
        'Regional Organizations',
      ]),
      moreLink('For more information, visit ', 'Grants.gov', 'https://www.grants.gov'),
    ],
    focusAreas: [
      'Health & Medicine',
      'Cardiovascular Research',
      'Lung & Blood Diseases',
      'Education & Training',
      'Biomedical Research',
    ],
    counties: ['All Counties'],
    states: ['All State(s)'],
    websiteUrl: 'https://www.grants.gov',
    relatedState: [
      rel(
        'nrs1',
        'Maryland Biomedical Research Partnership',
        'Maryland',
        'bi-heart-pulse',
        'red',
        '2026-10-28',
      ),
      rel(
        'nrs2',
        'Early-Career Cardiology Research Award',
        'Cardiology',
        'bi-heart',
        'crimson',
        '2026-10-26',
      ),
      rel(
        'nrs3',
        'Postdoctoral Fellows Transition Program',
        'Fellowship',
        'bi-mortarboard',
        'indigo',
        '2026-10-24',
      ),
      rel(
        'nrs4',
        'Pulmonary Disease Research Grant',
        'Pulmonary',
        'bi-droplet',
        'blue',
        '2026-10-22',
      ),
      rel(
        'nrs5',
        'Blood Disorders Clinical Research Fund',
        'Hematology',
        'bi-activity',
        'purple',
        '2026-10-20',
      ),
      rel(
        'nrs6',
        'Academic Medical Center Capacity Grant',
        'Academic',
        'bi-bank',
        'slate',
        '2026-10-18',
      ),
    ],
    relatedThematic: [
      rel(
        'nrt1',
        'NIH Mentored Career Development Award',
        'Career Development',
        'bi-star',
        'teal',
        '2026-10-27',
      ),
      rel(
        'nrt2',
        'Heart Disease Prevention Research Grant',
        'Heart Health',
        'bi-heart',
        'red',
        '2026-10-25',
      ),
      rel(
        'nrt3',
        'Biomedical Imaging Innovation Award',
        'Imaging',
        'bi-cpu',
        'indigo',
        '2026-10-23',
      ),
      rel(
        'nrt4',
        'Translational Research Training Program',
        'Training',
        'bi-clipboard',
        'green',
        '2026-10-21',
      ),
      rel(
        'nrt5',
        'Metabolic Disease Research Fellowship',
        'Metabolism',
        'bi-flower1',
        'orange',
        '2026-10-19',
      ),
      rel(
        'nrt6',
        'Sleep, Lung and Blood Research Initiative',
        'Lung & Blood',
        'bi-globe',
        'blue',
        '2026-10-17',
      ),
    ],
  },
];

// Saari list pages ki grants ek jagah (details dhundhne ke liye)
const allGrantCards = (): GrantCardData[] => [
  ...MOCK_GRANTS,
  ...MOCK_LATEST_GRANTS,
  ...MOCK_UPCOMING_GRANTS,
  ...MOCK_FREE_GRANTS,
  ...MOCK_ORG_GRANTS,
  ...MOCK_BIZ_GRANTS,
  ...MOCK_IND_GRANTS,
];

const toRelated = (g: GrantCardData, label: string): RelatedGrant => ({
  id: g.id,
  title: g.title,
  label,
  icon: g.icon ?? 'bi-geo-alt',
  tone: g.tone ?? 'blue',
  posted: g.posted ?? '',
});

// Baad me Api se aayega: this.api.getGrantDetail(id)
export const getGrantDetail = (id: string): GrantDetail | null => {
  const fixed = MOCK_GRANT_DETAILS.find((d) => d.id === id);
  if (fixed) return fixed;

  const all = allGrantCards();
  const g = all.find((c) => String(c.id) === id);
  if (!g) return null;

  const others = all.filter((c) => c.id !== g.id);
  const sameState = others.filter((c) => c.state === g.state);
  const sameArea = others.filter((c) => c.category === g.category);

  const text = g.description ?? g.title;
  const type = g.type ?? 'Grant';
  const funder = g.source === 'federal' ? 'US federal agency' : 'private foundation';

  return {
    id: String(g.id),
    title: g.title,
    shortTitle: g.title,
    intro: `${text} ${g.donor} invites proposals that strengthen communities.`,
    posted: g.posted ?? '',
    deadline: g.deadline,
    grantSize: g.amount,
    duration: 'Not Mentioned',
    donor: g.donor,
    category: type,
    overview: [
      para(
        `${text} ${g.donor} invites proposals from eligible applicants. Review the details below and visit the official website for the complete guidelines.`,
      ),
      head('About the Funder'),
      para(
        `${g.donor} is a ${funder} that supports work in ${g.category.toLowerCase()}. This ${type.toLowerCase()} is offered to applicants based in ${g.state}.`,
      ),
      head('Funding Details'),
      bullets([
        `Grant size: ${g.amount}`,
        `Funding type: ${type}`,
        `Focus area: ${g.category}`,
        `Location: ${g.state}`,
      ]),
      head('Eligibility Criteria'),
      bullets(g.eligibility?.length ? g.eligibility : DEFAULT_ELIGIBILITY),
      head('How to Apply'),
      bullets([
        'Read the full guidelines on the official website.',
        'Prepare your project summary, budget and supporting documents.',
        'Submit your application before the deadline.',
        'Keep a copy of the confirmation for your records.',
      ]),
      head('Key Dates'),
      bullets([
        `Posted: ${fmtDate(g.posted ?? '') || 'Not available'}`,
        `Deadline: ${g.deadline ? fmtDate(g.deadline) : 'Ongoing (rolling basis)'}`,
      ]),
      ...(g.donor ? [moreLink('For more information, visit ', g.donor, '', '.')] : []),
    ],
    focusAreas: [g.category, type],
    counties: ['All Counties'],
    states: [g.state],
    websiteUrl: '',
    // Pehle same state / same area wale, kam pade to baaki se bhar do
    relatedState: [...sameState, ...others.filter((c) => c.state !== g.state)]
      .slice(0, 8)
      .map((c) => toRelated(c, c.state)),
    relatedThematic: [...sameArea, ...others.filter((c) => c.category !== g.category)]
      .slice(0, 8)
      .map((c) => toRelated(c, c.category)),
  };
};
/* =====================================================
   mock data file ke ekdum END me ye paste karo
   (allGrantCards / fromToday upar already bane hain)
   Imports me add karo: DateByOption, GrantSizeOption, MultiFilterConfig
   ===================================================== */

/* =====================================================
   18. ADVANCED SEARCH page ka data
   ===================================================== */
export const ADV_PAGE: PageHeading = {
  eyebrow: 'FUNDING OPPORTUNITIES FOR A STRONGER TOMORROW',
  title: 'Advanced Grant Search',
  subtitle: 'Search, then tick the boxes to narrow down thousands of grants.',
};

export const ADV_DATE_BY: DateByOption[] = [
  { key: 'posted', label: 'Posted date' },
  { key: 'deadline', label: 'Deadline date' },
];

/* mock data file me purana ADV_GRANT_SIZES isse REPLACE karo
   (keys tumhare AdvancedFilter component ke grantSizes se match karti hain) */
export const ADV_GRANT_SIZES: GrantSizeOption[] = [
  { key: 'Less than $1000', label: 'Less than $1000', min: 0, max: 1_000 },
  { key: '$1000 to $10,000', label: '$1000 to $10,000', min: 1_000, max: 10_000 },
  { key: '$10,000 to $100,000', label: '$10,000 to $100,000', min: 10_000, max: 100_000 },
  { key: '$100,000 to $500,000', label: '$100,000 to $500,000', min: 100_000, max: 500_000 },
  { key: '$500,000 to $1 million', label: '$500,000 to $1 million', min: 500_000, max: 1_000_000 },
  { key: 'More than $1 million', label: 'More than $1 million', min: 1_000_000, max: Infinity },
];

export const ADV_GRANT_TYPES: GrantTypeOption[] = [
  { key: 'Awards, Prizes and Challenges', label: 'Awards, Prizes and Challenges' },
  { key: 'Events', label: 'Events' },
  { key: 'Scholarship', label: 'Scholarship' },
  { key: 'Grant', label: 'Grant' },
  { key: 'Training', label: 'Training' },
  { key: 'Fellowship', label: 'Fellowship' },
];

export const ADV_MULTI_FILTERS: MultiFilterConfig[] = [
  { key: 'states', label: 'State', placeholder: 'All states', icon: 'bi-geo-alt' },
  { key: 'areas', label: 'Area of interest', placeholder: 'All areas', icon: 'bi-bullseye' },
  { key: 'donors', label: 'Donor', placeholder: 'All donors', icon: 'bi-bank' },
];

export const ADV_SORT_OPTIONS: SortOption[] = [
  { key: 'deadline', label: 'Deadline: soonest' },
  { key: 'newest', label: 'Newest first' },
  { key: 'title', label: 'Title: A to Z' },
];

export const ADV_PAGE_SIZE = 12;
export const ADV_PAGE_SIZES = [12, 15, 25, 50, 100];
export const ADV_CLOSING_SOON_DAYS = 30;

/* ----- Bahut saara dummy data (auto-generate, 96 grants) ----- */
const ADV_STATES = Array.from(new Set(MOCK_STATES.map((s) => String(s.name))));
const ADV_AREAS = MOCK_AREAS.map((a) => String(a.name));
const ADV_DONORS = MOCK_DONORS.map((d) => String(d.name));

const ADV_STEMS = [
  'Community Impact Grant',
  'Innovation Fund',
  'Capacity Building Program',
  'Access & Equity Initiative',
  'Emerging Leaders Fellowship',
  'Partnership Award',
  'Resilience Fund',
  'Pilot Projects Grant',
  'Outreach & Education Program',
  'Sustainability Challenge',
  'Research Support Award',
  'Local Leadership Grant',
];
const ADV_AMOUNTS = [
  'Up to $5,000',
  '$5,000-$25,000',
  '$10,000-$40,000',
  '$25,000-$100,000',
  '$50,000-$250,000',
  '$100,000-$500,000',
  '$250,000-$2 million',
  'More than $1 million',
  'Not Available',
  '$15,000-$60,000',
];
const ADV_TYPES: NonNullable<GrantCardData['type']>[] = [
  'Grant',
  'Fellowship',
  'Scholarship',
  'Program',
];
/* Advance Search ke upar ke chips (key = filter ke checkbox wali key, wahi API ko jati hai) */
export const ADV_TYPE_CHIPS: { key: string; label: string; icon: string }[] = [
  { key: 'all', label: 'All Types', icon: 'bi-grid' },
  { key: 'Grant', label: 'Grants', icon: 'bi-currency-dollar' },
  { key: 'Fellowship', label: 'Fellowships', icon: 'bi-mortarboard' },
  { key: 'Scholarship', label: 'Scholarships', icon: 'bi-book' },
  { key: 'Training', label: 'Training', icon: 'bi-easel' },
  { key: 'Events', label: 'Events', icon: 'bi-calendar-event' },
  { key: 'Awards, Prizes and Challenges', label: 'Awards & Prizes', icon: 'bi-trophy' },
];

const ADV_ICONS = [
  'bi-geo-alt',
  'bi-heart',
  'bi-clipboard',
  'bi-fire',
  'bi-bullseye',
  'bi-bank',
  'bi-globe',
  'bi-star',
  'bi-mortarboard',
  'bi-palette',
  'bi-tree',
  'bi-droplet',
];
const ADV_TONES = [
  'blue',
  'red',
  'indigo',
  'gold',
  'pink',
  'slate',
  'green',
  'purple',
  'teal',
  'orange',
];

const advGenerated: GrantCardData[] = Array.from({ length: 96 }, (_, i) => {
  const category = ADV_AREAS[(i * 3) % ADV_AREAS.length];
  const state = ADV_STATES[(i * 7) % ADV_STATES.length];
  const year = i % 5 === 0 ? 2027 : 2026;
  return {
    id: 700 + i,
    title: `${ADV_STEMS[i % ADV_STEMS.length]} for ${category} ${year}`,
    donor: ADV_DONORS[(i * 5) % ADV_DONORS.length],
    amount: ADV_AMOUNTS[(i * 3) % ADV_AMOUNTS.length],
    state,
    category,
    // kuch expire ho chuke (negative), kuch jaldi band, kuch door, har 11th Ongoing
    deadline: i % 11 === 0 ? '' : fromToday(-12 + i * 3),
    posted: fromToday(-(i % 45)),
    type: ADV_TYPES[i % ADV_TYPES.length],
    source: i % 2 === 0 ? 'federal' : 'foundation',
    isNew: i % 9 === 0,
    description: `Supports ${category.toLowerCase()} work led by eligible applicants in ${state}.`,
    icon: ADV_ICONS[i % ADV_ICONS.length],
    tone: ADV_TONES[(i * 3) % ADV_TONES.length],
  } as GrantCardData;
});

// Advanced search in sab me dhundhega (purani sab pages ki grants + naya data)
// Duplicate ids hata diye jaate hain (MOCK_GRANTS / LATEST me kuch overlap ho sakta hai)
export const MOCK_ADV_GRANTS: GrantCardData[] = (() => {
  const seen = new Set<string>();
  return [...allGrantCards(), ...advGenerated].filter((g) => {
    const k = String(g.id);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
})();

/* =====================================================
   19. MY GRANTS page ka data
   ===================================================== */
export const MY_GRANT_SORT_OPTIONS: SortOption[] = [
  { key: 'deadline', label: 'Deadline: soonest' },
  { key: 'newest', label: 'Recently added' },
  { key: 'title', label: 'Title: A to Z' },
];

export const MY_GRANTS_CLOSING_DAYS = 14;

// Real app me ye user ke saved grants API se aayenge
// Dates fromToday() se bani hain, isliye "Closing soon" hamesha sahi dikhega
export const MOCK_MY_GRANTS: SavedGrantItem[] = [
  {
    id: 6,
    title: 'Second Chance Community-Based Reentry Program 2026',
    description: 'Reentry services that reduce recidivism and support returning citizens.',
    amount: '$100,000–$750,000',
    deadline: fromToday(3),
    category: 'Justice & Legal Aid',
    donor: 'Bureau of Justice Assistance',
    thumb: 'bank',
    favorite: false,
    addedOn: fromToday(-5),
  },
  {
    id: 8,
    title: 'CLAAP Award Young Talent Grant Program 2026',
    description: 'Arts and creative leadership award supporting emerging young talent.',
    amount: '$10,000–$60,000',
    deadline: fromToday(9),
    category: 'Arts & Culture',
    donor: 'Creative Leaders Arts Council',
    thumb: 'star',
    favorite: true,
    addedOn: fromToday(-8),
  },
  {
    id: 209,
    title: 'Second Chance Community-Based Reentry Program 2026',
    description: 'Reentry services that reduce recidivism and support returning citizens.',
    amount: '$100,000–$750,000',
    deadline: fromToday(20),
    category: 'Justice & Legal Aid',
    donor: 'Bureau of Justice Assistance',
    thumb: 'bank',
    favorite: false,
    addedOn: fromToday(-12),
  },
  {
    id: 9,
    title: 'Skills Applications for Martha’s Mentoring Programs 2026',
    description: 'Youth mentoring and skills development for underserved communities.',
    amount: 'Up to $40,000',
    deadline: fromToday(45),
    category: 'Children & Youth',
    donor: 'Martha’s Table Community Fund',
    thumb: 'edu',
    favorite: false,
    addedOn: fromToday(-15),
  },
  {
    id: 215,
    title: 'Second Chance Community-Based Reentry Program 2026',
    description: 'Reentry services that reduce recidivism and support returning citizens.',
    amount: '$100,000–$750,000',
    deadline: fromToday(62),
    category: 'Justice & Legal Aid',
    donor: 'Bureau of Justice Assistance',
    thumb: 'bank',
    favorite: false,
    addedOn: fromToday(-20),
  },
];

/* =====================================================
   20. MY FAVORITES page ka data
   ===================================================== */
// Real app me ye user ke favorite grants API se aayenge
export const MOCK_MY_FAVORITES: SavedGrantItem[] = [
  {
    id: 2,
    title: 'Rural Health Clinic Infrastructure & Capacity Grant 2026',
    description: 'Upgrades clinic buildings, equipment and staffing in rural areas.',
    amount: '$100,000–$500,000',
    deadline: fromToday(2),
    category: 'Health & Medicine',
    donor: 'Health Resources & Services Administration',
    thumb: 'bank',
    favorite: true,
    addedOn: fromToday(-3),
  },
  {
    id: 8,
    title: 'CLAAP Award Young Talent Grant Program 2026',
    description: 'Arts and creative leadership award supporting emerging young talent.',
    amount: '$10,000–$60,000',
    deadline: fromToday(9),
    category: 'Arts & Culture',
    donor: 'Creative Leaders Arts Council',
    thumb: 'star',
    favorite: true,
    addedOn: fromToday(-6),
  },
  {
    id: 12,
    title: 'Youth Digital Skills Fellowship',
    description: 'Supports young people building digital and entrepreneurial skills.',
    amount: '$10,000–$100,000',
    deadline: fromToday(30),
    category: 'Youth Development',
    donor: 'Ford Foundation',
    thumb: 'edu',
    favorite: true,
    addedOn: fromToday(-10),
  },
  {
    id: 9,
    title: 'Skills Applications for Martha’s Mentoring Programs 2026',
    description: 'Youth mentoring and skills development for underserved communities.',
    amount: 'Up to $40,000',
    deadline: fromToday(45),
    category: 'Children & Youth',
    donor: 'Martha’s Table Community Fund',
    thumb: 'edu',
    favorite: true,
    addedOn: fromToday(-14),
  },
];
/* =====================================================
   20. MY FAVORITES page ka data
   ===================================================== */
export const FAV_COLLECTIONS: FavCollection[] = [
  {
    kind: 'funding',
    label: 'Funding Opportunities',
    single: 'Funding Opportunity',
    icon: 'bi-currency-dollar',
    preview: 3,
  },
  {
    kind: 'proposal',
    label: 'Sample Proposals',
    single: 'Sample Proposal',
    icon: 'bi-file-earmark-text',
    preview: 2,
  },
  { kind: 'ebook', label: 'eBooks', single: 'eBook', icon: 'bi-book', preview: 0 },
  {
    kind: 'article',
    label: 'Featured Articles',
    single: 'Featured Article',
    icon: 'bi-file-text',
    preview: 0,
  },
  {
    kind: 'video',
    label: 'Training Videos',
    single: 'Training Video',
    icon: 'bi-camera-video',
    preview: 0,
  },
  {
    kind: 'course',
    label: 'Courses',
    single: 'Course',
    icon: 'bi-mortarboard',
    preview: 0,
    emptyText: 'Tap the bookmark on a course to keep it here.',
    emptyCta: 'Browse courses',
  },
  { kind: 'donor', label: 'Donor Profiles', single: 'Donor Profile', icon: 'bi-bank', preview: 0 },
];

// addedDaysAgo = kitne din pehle add hua, deadlineIn = aaj se kitne din baad (sirf funding)
const fav = (
  id: string | number,
  kind: FavKind,
  title: string,
  meta: string,
  tone: string,
  icon: string,
  addedDaysAgo: number,
  deadlineIn?: number,
): FavItem => ({
  id,
  kind,
  title,
  meta,
  tone,
  icon,
  addedOn: fromToday(-addedDaysAgo),
  deadline: deadlineIn === undefined ? undefined : fromToday(deadlineIn),
});

// Real app me ye user ke favorites API se aayenge
// Funding items ki id wahi hai jo MOCK_GRANTS me hai, taaki details page khule
export const MOCK_FAVORITES: FavItem[] = [
  // Funding Opportunities (10)
  fav(
    8,
    'funding',
    'CLAAP Award Young Talent Grant Program 2026',
    'Creative Leaders Arts Council',
    'purple',
    'bi-currency-dollar',
    1,
    19,
  ),
  fav(
    9,
    'funding',
    'Skills Applications for Martha’s Mentoring Programs 2026',
    'Martha’s Table Community Fund',
    'teal',
    'bi-currency-dollar',
    2,
    12,
  ),
  fav(
    1,
    'funding',
    'Submit Applications for Sundt Foundation Funds 2026',
    'Sundt Foundation',
    'blue',
    'bi-currency-dollar',
    3,
    5,
  ),
  fav(
    3,
    'funding',
    'STEM Education Access & Innovation Fund 2026',
    'National Science Foundation',
    'indigo',
    'bi-currency-dollar',
    4,
    55,
  ),
  fav(
    4,
    'funding',
    'Community Food Security & Urban Agriculture Grant 2026',
    'USDA National Institute of Food and Agriculture',
    'gold',
    'bi-currency-dollar',
    5,
    48,
  ),
  fav(
    5,
    'funding',
    'Women’s Economic Empowerment Initiative Grant 2026',
    'Global Fund for Women',
    'pink',
    'bi-currency-dollar',
    6,
    40,
  ),
  fav(
    7,
    'funding',
    'FWS Cooperative Endangered Species Conservation Fund 2026',
    'U.S. Fish & Wildlife Service',
    'green',
    'bi-currency-dollar',
    7,
    26,
  ),
  fav(
    2,
    'funding',
    'Rural Health Clinic Infrastructure & Capacity Grant 2026',
    'Health Resources & Services Administration',
    'red',
    'bi-currency-dollar',
    8,
    33,
  ),
  fav(
    6,
    'funding',
    'Second Chance Community-Based Reentry Program 2026',
    'Bureau of Justice Assistance',
    'slate',
    'bi-currency-dollar',
    9,
    70,
  ),
  fav(
    12,
    'funding',
    'Youth Digital Skills Fellowship',
    'Ford Foundation',
    'purple',
    'bi-currency-dollar',
    10,
    90,
  ),

  // Sample Proposals (4)
  fav(
    'p1',
    'proposal',
    'Infectious Disease Prevention and Awareness Program',
    'Health',
    'crimson',
    'bi-heart',
    1,
  ),
  fav(
    'p2',
    'proposal',
    'Renewable Energy Projects for Community Resilience',
    'Energy',
    'dark',
    'bi-lightning-charge',
    2,
  ),
  fav(
    'p3',
    'proposal',
    'Safe and Clean Water for Rural Communities',
    'Water & Sanitation',
    'blue',
    'bi-droplet',
    3,
  ),
  fav(
    'p4',
    'proposal',
    'Clean Mobility Initiatives for Sustainable Communities',
    'Environment',
    'green',
    'bi-tree',
    4,
  ),

  // eBooks (2)
  fav(
    'e1',
    'ebook',
    'The NGO Fundraising Handbook',
    'Community Development',
    'navy',
    'bi-people',
    1,
  ),
  fav('e2', 'ebook', 'Grant Writing Made Simple', 'Education', 'green', 'bi-mortarboard', 2),

  // Featured Articles (4)
  fav(
    'a1',
    'article',
    'How to Write a Winning Budget Narrative',
    'Proposal writing',
    'green',
    'bi-file-earmark-text',
    1,
  ),
  fav(
    'a2',
    'article',
    'Global Grants for Climate Change Mitigation & Adaptation',
    'Thematic funds',
    'orange',
    'bi-flower1',
    2,
  ),
  fav(
    'a3',
    'article',
    'Netherlands-Focused Grants: New Calls for Applications',
    'Regional focus',
    'purple',
    'bi-geo-alt',
    3,
  ),
  fav(
    'a4',
    'article',
    'Startup & Business Opportunities for South Africa',
    'Regional focus',
    'purple',
    'bi-geo-alt',
    4,
  ),

  // Training Videos (3)
  fav(
    'v1',
    'video',
    'Sustainable Small NGO Leadership – How to Avoid Burnout and Grow Your Organization',
    'Cheryl Hooper · NGO Management',
    'purple',
    'bi-camera-video',
    1,
  ),
  fav(
    'v2',
    'video',
    'Donor Engagement and Relationship Building',
    'Dr Christopher A. Johnson · Fundraising Planning and Strategies',
    'teal',
    'bi-camera-video',
    2,
  ),
  fav(
    'v3',
    'video',
    'Everything Feels Urgent: How Small NGO Leaders can Make Better Decisions',
    'Cheryl Hooper · NGO Management',
    'blue',
    'bi-camera-video',
    3,
  ),

  // Courses: abhi koi nahi (empty state dikhega)

  // Donor Profiles (2)
  fav(
    'd1',
    'donor',
    'Bureau of Justice Assistance',
    'Federal agency · Justice & Legal Aid',
    'slate',
    'bi-bank',
    1,
  ),
  fav(
    'd2',
    'donor',
    'Bill & Melinda Gates Foundation',
    'Private foundation · Global health',
    'teal',
    'bi-bank',
    2,
  ),
];

/* =====================================================
   21. MY ARCHIVES page ka data
   ===================================================== */
// Real app me ye user ke archived grants API se aayenge
export const MOCK_MY_ARCHIVES: ArchivedGrantItem[] = [
  {
    id: 'ar1',
    grantId: 2,
    title: 'Rural Health Clinic Infrastructure & Capacity Grant 2026',
    description: 'Strengthening rural clinics through infrastructure and workforce capacity.',
    amount: '$100,000–$500,000',
    deadline: fromToday(44),
    category: 'Health & Medicine',
    donor: 'Health Resources & Services Administration',
    icon: 'bi-heart',
    tone: 'red',
    archivedOn: fromToday(-1),
  },
  {
    id: 'ar2',
    grantId: 4,
    title: 'Community Food Security & Urban Agriculture Grant 2026',
    description: 'Local food systems, community gardens and urban farming projects.',
    amount: '$20,000–$300,000',
    deadline: fromToday(30),
    category: 'Agriculture Food & Nutrition',
    donor: 'USDA National Institute of Food and Agriculture',
    icon: 'bi-fire',
    tone: 'gold',
    archivedOn: fromToday(-2),
  },
  {
    id: 'ar3',
    grantId: 7,
    title: 'FWS Cooperative Endangered Species Conservation Fund 2026',
    description: 'Conservation funding for habitat protection and species recovery.',
    amount: '$50,000–$500,000',
    deadline: fromToday(9),
    category: 'Environment & Climate',
    donor: 'U.S. Fish & Wildlife Service',
    icon: 'bi-globe',
    tone: 'green',
    archivedOn: fromToday(-3),
  },
  {
    id: 'ar4',
    grantId: 2,
    title: 'Rural Health Clinic Infrastructure & Capacity Grant 2026',
    description: 'Strengthening rural clinics through infrastructure and workforce capacity.',
    amount: '$100,000–$500,000',
    deadline: fromToday(61),
    category: 'Health & Medicine',
    donor: 'Health Resources & Services Administration',
    icon: 'bi-heart',
    tone: 'red',
    archivedOn: fromToday(-4),
  },
  {
    id: 'ar5',
    grantId: 4,
    title: 'Community Food Security & Urban Agriculture Grant 2026',
    description: 'Local food systems, community gardens and urban farming projects.',
    amount: '$20,000–$300,000',
    deadline: fromToday(47),
    category: 'Agriculture Food & Nutrition',
    donor: 'USDA National Institute of Food and Agriculture',
    icon: 'bi-fire',
    tone: 'gold',
    archivedOn: fromToday(-5),
  },
];

/* =====================================================
   22. SAVED SEARCHES page ka data
   ===================================================== */
export const SAVED_SEARCH_LIMIT = 10;

export const SAVED_SEARCH_SORT_OPTIONS: SavedSearchSortOption[] = [
  { key: 'recent', label: 'Recently saved' },
  { key: 'name', label: 'Name: A to Z' },
  { key: 'matches', label: 'Most matches' },
];

export const SAVED_SEARCH_ALERTS: AlertOption[] = [
  { key: 'off', label: 'Off' },
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

// Real app me ye user ki saved searches API se aayengi
export const MOCK_SAVED_SEARCHES: SavedSearchItem[] = [
  {
    id: 1,
    name: 'Community development, closing soon',
    savedOn: fromToday(-6),
    chips: ['Grants', 'Community Development', 'Closing in 30 days'],
    matches: 1,
    newThisWeek: 1,
    alert: 'off',
    params: { type: 'Grant', area: 'Community Development', closing: '30' },
  },
  {
    id: 2,
    name: 'Large grants over $500,000',
    savedOn: fromToday(-10),
    chips: ['Grants', '$500,000 to $1 million', 'More than $1 million'],
    matches: 3,
    newThisWeek: 3,
    alert: 'weekly',
    params: { type: 'Grant', size: '500k-1m,gt1m' },
  },
];

/* =====================================================
   23. DOWNLOAD LIST page ka data
   ===================================================== */
export const DOWNLOAD_LIMIT = 48; // annual plan me saal ki limit
export const DOWNLOAD_MONTHLY_LIMIT = 4; // monthly plan me mahine ki limit
export const MOCK_DOWNLOAD_USED = 2; // abhi tak kitne download use ho chuke (API se aayega)

export const DOWNLOAD_PAGE_TEXT: DownloadPageText = {
  title: 'Your Download List',
  subtitle: 'Your saved sample proposals, ready to download.',
  heading:
    'Below is the list of Sample Proposals you have added for downloading. You can remove proposals you do not wish to download and add new ones.',
  noteStart: 'Please note that Premium Members can download up to',
  noteMiddle: 'sample proposals in a year if you are on an annual plan and up to',
  noteEnd:
    'proposals in a month if you are on a monthly plan. As downloading of sample proposals can be easily misused online, we have put restrictions on the number of downloads allowed.',
  addMore: 'Add more proposals',
  downloadAll: 'Download all pending',
  emptyTitle: 'Your download list is empty',
  emptyText: 'Go to Sample Proposals and tap "Add to Download List".',
  emptyCta: 'Browse Sample Proposals',
};

// Book cover ke colours (title ke hisaab se apne aap ek colour chunta hai)
export const DOWNLOAD_COVER_PALETTE: [string, string][] = [
  ['#1f8a52', '#0e4a2b'],
  ['#8a4a22', '#4d2810'],
  ['#2f78d8', '#164a9a'],
  ['#4a3fb0', '#2a2178'],
  ['#c01c3a', '#780f24'],
  ['#a3189a', '#5f0b5a'],
];

// Real app me ye user ki download list API se aayegi. url me real PDF ka link daalna
export const MOCK_DOWNLOAD_LIST: DownloadItem[] = [
  {
    id: 101,
    title:
      'Sample Proposal on "Towards a Greener Future: A Comprehensive Proposal for Sustainable Livestock Management"',
    done: true,
  },
  {
    id: 102,
    title: 'Implementation of Rainwater Harvesting Systems in [Community]',
    done: true,
  },
  {
    id: 103,
    title: 'Supply and Installation of a Public Lighting Network Using Solar Street Lamps',
    done: false,
  },
  {
    id: 104,
    title: 'Sample Proposal on Women Empowerment in Agriculture',
    done: false,
  },
  {
    id: 105,
    title:
      'Promoting Women in Politics: Strategies for Increasing Representation and Overcoming Barriers',
    done: false,
  },
];
/* =====================================================
   24. MY INVOICES page ka data
   ===================================================== */
export const INVOICE_PAGE_TEXT: InvoicePageText = {
  title: 'My Invoices',
  subtitle: 'Your payment history and membership invoices.',
  emptyText: 'No invoices yet.',
};

export const INVOICE_COLUMNS: string[] = [
  'Invoice ID',
  'Invoice Date',
  'Plan Amount',
  'Net Amount',
  'Payment Type',
  'Plan Duration',
  'Status',
];

// Real app me ye user ke invoices API se aayenge
export const MOCK_INVOICES: InvoiceItem[] = [
  {
    id: 'USIN-202409-00008/USD-01',
    date: '2024-09-11',
    plan: 'USD 1',
    net: 'USD 1',
    via: 'Stripe',
    dur: '1 Year',
    end: '2026-07-09',
    status: 'Success',
  },
  {
    id: 'IN-202003-00032/INR-10',
    date: '2024-07-08',
    plan: 'INR 10',
    net: 'INR 10',
    via: 'InstaMojo',
    dur: '1 Year',
    end: '2025-07-08',
    status: 'Success',
  },
];

/* =====================================================
   25. DONOR SEARCH page ka data
   ===================================================== */
export const DONOR_PAGE_TEXT: DonorPageText = {
  titleStart: 'Donor',
  titleAccent: 'Search',
  subtitle:
    'Find funders by country, focus and area of interest, and save the ones you want to approach.',
  tutorialBtn: 'Watch video tutorial',
  searchPlaceholder: 'Donor name or topic',
  searchBtn: 'Search',
  filterTitle: 'Search filters',
  popularTitle: 'Popular searches',
  savedLabel: 'Saved',
  emptyTitle: 'No donors match your filters',
  emptyText: 'Try removing a filter or searching a different keyword.',
  emptySavedTitle: 'You have not saved any donors yet',
  emptySavedText: 'Tap the heart on a donor to save it here.',
  resetBtn: 'Reset filters',
  tutorialTitle: 'How to search donor profiles',
  tutorialSteps: [
    'Pick a donor country, a focus country or both.',
    'Choose an area of interest, or type a keyword such as a topic or donor name.',
    'Tap the heart on any donor to save it, then use Saved to review your shortlist.',
  ],
};

export const DONOR_SORT_OPTIONS: DonorSortOption[] = [
  { key: 'newest', label: 'Newest first' },
  { key: 'az', label: 'Name A–Z' },
  { key: 'za', label: 'Name Z–A' },
  { key: 'country', label: 'Country' },
];

export const DONOR_PAGE_SIZES = [10, 25, 50, 100];
export const DONOR_DEFAULT_PAGE_SIZE = 10;

// Avatar ke colours
export const DONOR_COLORS = ['#2a5b9d', '#15803d', '#7c3aed', '#c2410c', '#be185d', '#a16207'];

// Left filter ke sections (naya section chahiye? bas yahan ek object add karo)
export const DONOR_FILTER_SECTIONS: DonorFilterSection[] = [
  {
    key: 'countries',
    label: 'Donor Country',
    icon: 'bi-geo-alt',
    placeholder: 'Search Donor Country...',
    empty: 'No countries found',
  },
  {
    key: 'focuses',
    label: 'Focus Country',
    icon: 'bi-globe2',
    placeholder: 'Search Focus Country...',
    empty: 'No countries found',
  },
  {
    key: 'areas',
    label: 'Areas of Interest',
    icon: 'bi-bullseye',
    placeholder: 'Search Area of Interest...',
    empty: 'No areas found',
  },
];

// area = neeche donors me jo area naam use hua hai wahi likhna
export const DONOR_POPULAR: DonorPopularSearch[] = [
  { label: 'Grant Giving Funders for Education', area: 'Education' },
  { label: 'Global Donors for Children', area: 'Children' },
  { label: 'International Donors Giving Grant for Women', area: 'Women' },
  { label: 'Grant Making Foundations for Human Rights', area: 'Human Rights' },
  { label: 'Funders for Agriculture, Food and Nutrition', area: 'Agriculture & Food' },
  { label: 'Donors for Environment Conservation and Wildlife', area: 'Environment' },
  { label: 'Global Funder for Alleviation of Poverty', area: 'Poverty Alleviation' },
  { label: 'Grant Giving Foundations for Empowerment of Youth', area: 'Youth' },
  {
    label: 'Top Foundations giving grant for Water, Sanitation and Hygiene',
    area: 'Water & Sanitation',
  },
  { label: 'Top Donors for Healthcare Projects around the Globe', area: 'Health' },
];

const DONOR_UK = 'United Kingdom';
const DONOR_US = 'United States';

const donorSlug = (s: string): string => s.toLowerCase().replace(/[^a-z]+/g, '-');

const mkDonor = (
  id: number,
  name: string,
  country: string,
  focus: string,
  areas: string[],
  posted: string,
  url?: string,
): DonorItem => ({
  id,
  name,
  country,
  focus,
  areas,
  posted,
  url: url ?? `https://www.example.org/${donorSlug(name)}`,
});

// Real app me ye donors API se aayenge
export const MOCK_DONOR_LIST: DonorItem[] = [
  mkDonor(
    1,
    'Advancing Peace and Stability in Sinjar',
    'Iraq',
    'Iraq',
    ['Community Development'],
    '2026-06-29',
    'https://arabstates.unwomen.org/en',
  ),
  mkDonor(
    2,
    'Discover Graduate Programme',
    DONOR_UK,
    DONOR_UK,
    ['Community Engagement'],
    '2026-06-29',
    'https://www.vodacom.com/',
  ),
  mkDonor(
    3,
    'Achlachan Wind Farm Community Fund for Local Development',
    DONOR_UK,
    DONOR_UK,
    ['Community Development'],
    '2026-06-29',
    'https://www.foundationscotland.org.uk/',
  ),
  mkDonor(
    4,
    'Stronger Communities Fund',
    DONOR_UK,
    DONOR_UK,
    ['Community Development'],
    '2026-06-29',
    'https://www.welovemcrcharity.org/',
  ),
  mkDonor(
    5,
    'Triton Knoll Offshore Community Wind Farm Fund',
    DONOR_UK,
    DONOR_UK,
    ['Community Development'],
    '2026-06-29',
    'https://www.example.org/triton-knoll-fund',
  ),
  mkDonor(
    6,
    'Caithness Futures Fund Supporting Community Wellbeing and Development',
    DONOR_UK,
    DONOR_UK,
    ['Community Engagement'],
    '2026-06-29',
    'https://www.developmentaid.org/',
  ),
  mkDonor(
    7,
    'Harry Payne Fund Supporting Disadvantaged Communities',
    DONOR_UK,
    DONOR_UK,
    ['Community Development'],
    '2026-06-29',
    'https://www.heartofenglandcf.org/',
  ),
  mkDonor(
    8,
    'Helpusadopt.org',
    DONOR_US,
    DONOR_US,
    ['Family', 'Financial Assistance', 'Financial Management', 'Accounts and Finance'],
    '2026-05-27',
    'https://www.helpusadopt.org/',
  ),
  mkDonor(
    9,
    'Partnership for Economic Policy',
    'Kenya',
    'Kenya',
    ['Economic Development'],
    '2026-05-27',
    'https://www.pep-net.org/',
  ),
  mkDonor(10, 'Global Education Access Fund', DONOR_US, 'Global', ['Education'], '2026-06-28'),
  mkDonor(
    11,
    "Little Steps Children's Trust",
    DONOR_UK,
    DONOR_UK,
    ['Children', 'Family'],
    '2026-06-27',
  ),
  mkDonor(
    12,
    'Women Rising Foundation',
    'Canada',
    'Kenya',
    ['Women', 'Economic Development'],
    '2026-06-26',
  ),
  mkDonor(13, 'Rights First Giving Circle', 'Netherlands', 'India', ['Human Rights'], '2026-06-24'),
  mkDonor(
    14,
    'Harvest Together Grant',
    'Germany',
    'Nigeria',
    ['Agriculture & Food', 'Poverty Alleviation'],
    '2026-06-22',
  ),
  mkDonor(15, 'Wildlife and Wetlands Trust', 'Australia', 'Global', ['Environment'], '2026-06-20'),
  mkDonor(
    16,
    'Bright Futures Youth Fund',
    DONOR_US,
    DONOR_US,
    ['Youth', 'Education'],
    '2026-06-18',
  ),
  mkDonor(
    17,
    'Clean Water for All Initiative',
    'Switzerland',
    'Kenya',
    ['Water & Sanitation', 'Health'],
    '2026-06-16',
  ),
  mkDonor(
    18,
    'Community Health Partners Fund',
    DONOR_UK,
    'India',
    ['Health', 'Community Development'],
    '2026-06-14',
  ),
  mkDonor(
    19,
    'Pathways Out of Poverty Fund',
    'Sweden',
    'Nigeria',
    ['Poverty Alleviation', 'Economic Development'],
    '2026-06-12',
  ),
  mkDonor(
    20,
    'Nordic Climate Action Grant',
    'Norway',
    'Global',
    ['Environment', 'Community Development'],
    '2026-06-10',
  ),
  mkDonor(
    21,
    'Safe Schools Giving Foundation',
    'Ireland',
    'Ireland',
    ['Education', 'Children'],
    '2026-06-08',
  ),
  mkDonor(
    22,
    'Rural Livelihoods Support Fund',
    'Denmark',
    'Kenya',
    ['Agriculture & Food', 'Economic Development'],
    '2026-06-06',
  ),
  mkDonor(
    23,
    "Equal Voices Women's Fund",
    'Kenya',
    'India',
    ['Women', 'Human Rights'],
    '2026-06-04',
  ),
  mkDonor(
    24,
    'Youth Leadership Seed Grant',
    'Singapore',
    'Nigeria',
    ['Youth', 'Community Development'],
    '2026-06-02',
  ),
  mkDonor(
    25,
    'Sanitation and Hygiene Alliance',
    'Netherlands',
    'Global',
    ['Water & Sanitation'],
    '2026-05-30',
  ),
  mkDonor(
    26,
    'Family Support Network Grant',
    DONOR_US,
    DONOR_US,
    ['Family', 'Financial Assistance'],
    '2026-05-28',
  ),
  mkDonor(
    27,
    'Small Business Boost Fund',
    'India',
    'Kenya',
    ['Economic Development', 'Financial Management'],
    '2026-05-25',
  ),
  mkDonor(
    28,
    'Digital Learning Foundation',
    'Finland',
    'India',
    ['Education', 'Youth'],
    '2026-05-22',
  ),
  mkDonor(
    29,
    'Coastal Communities Resilience Fund',
    'Japan',
    'Nigeria',
    ['Environment', 'Community Engagement'],
    '2026-05-20',
  ),
  mkDonor(30, 'Maternal Health Initiative', 'France', 'Global', ['Health', 'Women'], '2026-05-18'),
  mkDonor(
    31,
    'Food Security Partnership',
    'Italy',
    'Italy',
    ['Agriculture & Food', 'Health'],
    '2026-05-15',
  ),
  mkDonor(
    32,
    'Inclusive Growth Foundation',
    'Belgium',
    'Kenya',
    ['Economic Development', 'Poverty Alleviation'],
    '2026-05-12',
  ),
  mkDonor(
    33,
    'Civic Voices Engagement Fund',
    'South Africa',
    'India',
    ['Community Engagement', 'Human Rights'],
    '2026-05-10',
  ),
  mkDonor(
    34,
    'Youth Skills for Work Grant',
    'Nigeria',
    'Nigeria',
    ['Youth', 'Economic Development'],
    '2026-05-08',
  ),
  mkDonor(
    35,
    'Neighbourhood Renewal Trust',
    DONOR_UK,
    'Global',
    ['Community Development', 'Community Engagement'],
    '2026-05-06',
  ),
  mkDonor(
    36,
    'Child Nutrition Giving Programme',
    'India',
    'India',
    ['Children', 'Agriculture & Food'],
    '2026-05-04',
  ),
  mkDonor(
    37,
    'Accounts and Audit Support Fund',
    DONOR_US,
    'Kenya',
    ['Accounts and Finance', 'Financial Management'],
    '2026-05-02',
  ),
  mkDonor(
    38,
    'Peace and Dialogue Fund',
    'Spain',
    'India',
    ['Human Rights', 'Community Engagement'],
    '2026-04-28',
  ),
  mkDonor(
    39,
    'Climate Smart Farming Grant',
    'Kenya',
    'Nigeria',
    ['Agriculture & Food', 'Environment'],
    '2026-04-25',
  ),
  mkDonor(
    40,
    'Women in Enterprise Fund',
    'Ghana',
    'Global',
    ['Women', 'Economic Development'],
    '2026-04-22',
  ),
];

// Filter ki lists donors se apne aap ban jaati hain
const donorUniq = (list: string[]): string[] =>
  Array.from(new Set(list)).sort((a, b) => a.localeCompare(b));

export const DONOR_COUNTRIES: string[] = donorUniq(MOCK_DONOR_LIST.map((d) => d.country));
export const DONOR_FOCUS_COUNTRIES: string[] = [
  'Global',
  ...donorUniq(MOCK_DONOR_LIST.map((d) => d.focus).filter((f) => f !== 'Global')),
];
export const DONOR_AREA_LIST: string[] = donorUniq(MOCK_DONOR_LIST.flatMap((d) => d.areas));
export const MOCK_SAVED_DONOR_IDS: number[] = [1, 3];
/* =====================================================
   26. FUNDING ALERTS page ka data
   ===================================================== */
export const FA_MAX = 10; // countries / areas ki limit

export const FA_STATES: string[] = [
  'Alabama',
  'Alaska',
  'Arizona',
  'Arkansas',
  'California',
  'Colorado',
  'Connecticut',
  'Delaware',
  'District of Columbia',
  'Florida',
  'Georgia',
  'Hawaii',
  'Idaho',
  'Illinois',
  'Indiana',
  'Iowa',
  'Kansas',
  'Kentucky',
  'Louisiana',
  'Maine',
  'Maryland',
  'Massachusetts',
  'Michigan',
  'Minnesota',
  'Mississippi',
  'Missouri',
  'Montana',
  'Nebraska',
  'Nevada',
  'New Hampshire',
  'New Jersey',
  'New Mexico',
  'New York',
  'North Carolina',
  'North Dakota',
  'Ohio',
  'Oklahoma',
  'Oregon',
  'Pennsylvania',
  'Rhode Island',
  'South Carolina',
  'South Dakota',
  'Tennessee',
  'Texas',
  'Utah',
  'Vermont',
  'Virginia',
  'Washington',
  'West Virginia',
  'Wisconsin',
  'Wyoming',
];

export const FA_AREAS: string[] = [
  'Accidents & Traffic Safety',
  'Accounts and Finance',
  'Agriculture Food & Nutrition',
  'Animals & Wildlife',
  'Arts & Culture',
  'Children & Youth',
  'Climate Change',
  'Community Development',
  'Democracy & Governance',
  'Disaster Relief',
  'Disability',
  'Education',
  'Energy',
  'Environment',
  'Gender & Women',
  'Health',
  'Human Rights',
  'Humanitarian Aid',
  'Justice & Legal Aid',
  'Livelihoods',
  'Peace & Security',
  'Small Business & Entrepreneurship',
  'Water & Sanitation',
];

export const FA_PICKERS: FundingAlertPickerConfig[] = [
  {
    key: 'states',
    title: 'State/States',
    icon: 'bi-geo-alt',
    placeholder: 'Search states...',
    noun: 'states',
    emptyText: 'No state selected yet. Tick a state from the list above.',
  },
  {
    key: 'areas',
    title: 'Thematic Areas of Interest',
    icon: 'bi-bullseye',
    placeholder: 'Search thematic areas...',
    noun: 'thematic areas',
    emptyText: 'No thematic area selected yet. Tick an area from the list above.',
  },
];

export const FA_FREQ_OPTIONS: FundingAlertFreqOption[] = [
  { key: 'Daily', title: 'Daily', sub: 'Every morning, new matches only' },
  { key: 'Weekly', title: 'Weekly', sub: 'One digest every Monday' },
  { key: 'Monthly', title: 'Monthly', sub: 'A round-up on the 1st' },
];

// Email preview me "closes in X days" ke liye
export const FA_PREVIEW_DAYS: number[] = [12, 21, 35];

// Real app me ye user ki saved settings API se aayengi
export const MOCK_FA_SETTINGS: FundingAlertSettings = {
  states: ['Alabama', 'California', 'Texas'],
  areas: [
    'Accidents & Traffic Safety',
    'Accounts and Finance',
    'Agriculture Food & Nutrition',
    'Animals & Wildlife',
  ],
  frequency: 'Daily',
};

export const FA_PAGE_TEXT: FundingAlertPageText = {
  title: 'Specific Funding Alert Settings',
  tipTitle: 'About Specific Email Funding Alerts',
  tipText:
    'Specific Email Funding Alerts is a special type of feature for Premium Members where they can opt-in to receive information about the latest grants and other related resources based on their state/states and/or thematic area/s of work or interest directly in their email inbox. This feature is useful to keep track of the latest and relevant opportunities in your sector and for your location so that you can apply on time. After you select and save your preferences below, you will start receiving specific and relevant email funding alerts and other related information based on your state/states and thematic area/s of work or interest.',
  tutorialBtn: '▶ Watch video tutorial',
  deliveryTitle: 'Delivery schedule',
  deliverySub: 'How often should we email you matching grants?',
  checklist: [
    'Only grants that match your countries and thematic areas',
    'Direct links and deadlines in every email',
    'Change or pause your alerts at any time',
  ],
  sendTitle: 'Sent to your account email',
  sendText: 'Want a different address? Update it in Profile / Settings.',
  previewTitle: 'Email preview',
  previewTag: 'Sample',
  previewNote: 'Example layout only — your real alerts contain live grants.',
  previewEmpty: 'Pick a country and a thematic area to see how your alert will look.',
  howTitle: 'How your alerts work',
  howSub: 'Set it once and let the right grants find you.',
  steps: [
    {
      title: 'Choose your focus',
      text: 'Pick up to 10 states and 10 thematic areas that match your work.',
    },
    {
      title: 'We match new grants',
      text: 'Every new opportunity is checked against your picks as soon as it is published.',
    },
    {
      title: 'Apply on time',
      text: 'Get an email with the deadline and a direct link, so you never miss a closing date.',
    },
  ],
  tipBold: 'Tip:',
  tipBody:
    ' Start with 3–5 thematic areas. A tighter list means a cleaner inbox with more relevant grants.',
  unsaved: 'You have unsaved changes',
  savedToast: 'Alert preferences saved',
  tutorialUrl: '',
};
/* =====================================================
   27. ALERT GRANTS page ka data
   ===================================================== */
export const AG_PAGE_SIZE = 8;

// Routes (apne routes ke hisaab se badlo)
export const AG_ROUTE_EDIT = '/funding-alerts';
export const AG_ROUTE_DETAIL = '/grant';

export const AG_EMPTY_FILTERS: AlertGrantFilters = { state: '', area: '', from: '', to: '' };

export const AG_SORT_OPTIONS: AlertGrantSortOption[] = [
  { key: 'newest', label: 'Newest first' },
  { key: 'deadline', label: 'Deadline: soonest' },
  { key: 'relevant', label: 'Most Relevant' },
];

export const AG_PAGE_TEXT: AlertGrantsPageText = {
  title: 'Alert Grants',
  subtitle: 'Grants that match the states and thematic areas you set in Funding Alerts.',
  editBtn: 'Edit alert settings',
  stateLabel: 'State',
  stateAll: 'All my states',
  areaLabel: 'Alert area',
  areaAll: 'All my alert areas',
  fromLabel: 'Published From',
  toLabel: 'Published To',
  searchBtn: 'Search',
  resetBtn: 'Reset',
  listTitle: 'Matching Grants',
  noAreasText: 'You have not set any thematic areas yet.',
  setupBtn: 'Set up Funding Alerts',
  noMatchText: 'No grants match these filters.',
  noAreaChips: 'No alert areas selected',
};
// Alert area => kaun si grant categories us area me aati hain
// (Real app me ye matching API / backend karega)
export const AG_AREA_CATEGORY_MAP: Record<string, string[]> = {
  'Accidents & Traffic Safety': ['Community Development'],
  'Accounts and Finance': ['Small Business & Entrepreneurship'],
  'Agriculture Food & Nutrition': ['Agriculture Food & Nutrition'],
  'Animals & Wildlife': ['Biodiversity', 'Environment & Climate'],
  'Arts & Culture': ['Arts & Culture'],
  'Children & Youth': ['Children & Youth', 'Youth Development'],
  'Climate Change': ['Environment & Climate'],
  'Community Development': ['Community Development'],
  'Democracy & Governance': ['Justice & Legal Aid'],
  'Disaster Relief': ['Community Development'],
  Disability: ['Health & Medicine'],
  Education: ['Education & Training'],
  Energy: ['Environment & Climate'],
  Environment: ['Environment & Climate', 'Biodiversity'],
  'Gender & Women': ['Women & Girls'],
  Health: ['Health & Medicine', 'Maternal Health'],
  'Human Rights': ['Justice & Legal Aid'],
  'Humanitarian Aid': ['Community Development'],
  'Justice & Legal Aid': ['Justice & Legal Aid'],
  Livelihoods: ['Small Business & Entrepreneurship', 'Agriculture Food & Nutrition'],
  'Peace & Security': ['Justice & Legal Aid'],
  'Small Business & Entrepreneurship': ['Small Business & Entrepreneurship'],
  'Water & Sanitation': ['Environment & Climate'],
};
/* =====================================================
   ALERT GRANTS ke liye extra dummy data
   mock-data.ts me MOCK_IND_GRANTS ke ekdum NEECHE paste karo
   (section 17 "GRANT DETAILS" se PEHLE). fromToday upar already bana hai.
   Saved alerts (Alabama / California / Texas + Community Development,
   Small Business, Agriculture, Biodiversity, Environment) ko match karte hain.
   deadlineIn = null => Ongoing (deadline '')
   ===================================================== */
const agGrant = (
  id: number,
  title: string,
  donor: string,
  amount: string,
  state: string,
  category: string,
  deadlineIn: number | null,
  postedAgo: number,
  type: NonNullable<GrantCardData['type']>,
  source: 'federal' | 'foundation',
  icon: string,
  tone: string,
  description: string,
  isNew = false,
): GrantCardData => ({
  id,
  title,
  donor,
  amount,
  state,
  category,
  deadline: deadlineIn === null ? '' : fromToday(deadlineIn),
  posted: fromToday(-postedAgo),
  type,
  source,
  isNew,
  description,
  icon,
  tone,
});

export const MOCK_ALERT_GRANTS: GrantCardData[] = [
  /* ---------- Alabama ---------- */
  agGrant(
    801,
    'Neighborhood Safety & Resilience Grant',
    'Alabama Community Foundation',
    '$10,000-$60,000',
    'Alabama',
    'Community Development',
    8,
    1,
    'Grant',
    'foundation',
    'bi-house',
    'blue',
    'Funds resident-led safety and resilience projects in Alabama neighborhoods.',
    true,
  ),
  agGrant(
    802,
    'Gulf Coast Recovery Partnership',
    'Gulf Coast Recovery Alliance',
    '$25,000-$200,000',
    'Alabama',
    'Community Development',
    21,
    3,
    'Program',
    'foundation',
    'bi-shield-check',
    'indigo',
    'Supports coastal towns rebuilding community spaces after storms.',
  ),
  agGrant(
    803,
    'Black Belt Farm Cooperative Grant',
    'USDA Rural Development',
    '$30,000-$250,000',
    'Alabama',
    'Agriculture Food & Nutrition',
    34,
    2,
    'Grant',
    'federal',
    'bi-flower1',
    'gold',
    'Helps small farm cooperatives in rural Alabama reach new markets.',
    true,
  ),
  agGrant(
    804,
    'School Garden Nutrition Program',
    'Alabama Food Bank Network',
    '$5,000-$30,000',
    'Alabama',
    'Agriculture Food & Nutrition',
    15,
    6,
    'Program',
    'foundation',
    'bi-fire',
    'orange',
    'School gardens and cooking classes that improve child nutrition.',
  ),
  agGrant(
    805,
    'Main Street Startup Boost',
    'Alabama Small Business Council',
    '$10,000-$75,000',
    'Alabama',
    'Small Business & Entrepreneurship',
    27,
    4,
    'Grant',
    'foundation',
    'bi-shop',
    'green',
    'Seed capital for new storefronts and local service businesses.',
  ),
  agGrant(
    806,
    'Minority Entrepreneurs Growth Fund',
    'U.S. Small Business Administration',
    '$25,000-$150,000',
    'Alabama',
    'Small Business & Entrepreneurship',
    48,
    9,
    'Grant',
    'federal',
    'bi-graph-up-arrow',
    'teal',
    'Capital and coaching for minority-owned businesses ready to scale.',
  ),
  agGrant(
    807,
    'Wetlands Restoration Initiative',
    'Environmental Protection Agency',
    '$50,000-$400,000',
    'Alabama',
    'Environment & Climate',
    62,
    5,
    'Grant',
    'federal',
    'bi-droplet',
    'green',
    'Restores wetlands that reduce flooding and filter water.',
  ),
  agGrant(
    808,
    'Longleaf Pine Habitat Program',
    'U.S. Fish & Wildlife Service',
    '$40,000-$300,000',
    'Alabama',
    'Biodiversity',
    41,
    12,
    'Program',
    'federal',
    'bi-tree',
    'green',
    'Protects longleaf pine forests and the species that depend on them.',
  ),
  agGrant(
    809,
    'Rolling Community Microgrants',
    'Alabama Community Foundation',
    '$2,000-$10,000',
    'Alabama',
    'Community Development',
    null,
    7,
    'Grant',
    'foundation',
    'bi-geo-alt',
    'blue',
    'Open all year for small neighborhood improvement projects.',
  ),
  agGrant(
    810,
    'Open Call: Fresh Food Access',
    'Feeding America Partners',
    '$5,000-$40,000',
    'Alabama',
    'Agriculture Food & Nutrition',
    null,
    10,
    'Program',
    'foundation',
    'bi-flower1',
    'gold',
    'Cold storage and transport support for local food pantries.',
  ),

  /* ---------- California ---------- */
  agGrant(
    811,
    'Bay Area Small Business Resilience Grant',
    'Golden State Business Fund',
    '$15,000-$100,000',
    'California',
    'Small Business & Entrepreneurship',
    12,
    1,
    'Grant',
    'foundation',
    'bi-briefcase',
    'indigo',
    'Working capital for small businesses recovering from a setback.',
    true,
  ),
  agGrant(
    812,
    'Clean Tech Startup Accelerator',
    'U.S. Department of Energy',
    '$100,000-$500,000',
    'California',
    'Small Business & Entrepreneurship',
    55,
    4,
    'Program',
    'federal',
    'bi-lightning-charge',
    'gold',
    'Moves clean energy ideas from the lab into the market.',
  ),
  agGrant(
    813,
    'Coastal Climate Adaptation Grant',
    'California Climate Fund',
    '$75,000-$600,000',
    'California',
    'Environment & Climate',
    30,
    2,
    'Grant',
    'foundation',
    'bi-globe',
    'teal',
    'Helps coastal communities prepare for sea-level rise and heat.',
    true,
  ),
  agGrant(
    814,
    'Wildfire Resilience Landscapes Program',
    'U.S. Forest Service',
    '$100,000-$1 million',
    'California',
    'Environment & Climate',
    74,
    8,
    'Program',
    'federal',
    'bi-fire',
    'orange',
    'Funds forest thinning and fire-smart community planning.',
  ),
  agGrant(
    815,
    'Pollinator Corridor Grant',
    'National Fish and Wildlife Foundation',
    '$20,000-$150,000',
    'California',
    'Biodiversity',
    25,
    3,
    'Grant',
    'foundation',
    'bi-flower1',
    'green',
    'Restores native plantings that protect bees and butterflies.',
  ),
  agGrant(
    816,
    'Endangered Species Recovery Fund',
    'U.S. Fish & Wildlife Service',
    '$50,000-$450,000',
    'California',
    'Biodiversity',
    88,
    14,
    'Grant',
    'federal',
    'bi-globe',
    'green',
    'Habitat protection and species recovery across California.',
  ),
  agGrant(
    817,
    'Central Valley Sustainable Farming Grant',
    'USDA National Institute of Food and Agriculture',
    '$40,000-$300,000',
    'California',
    'Agriculture Food & Nutrition',
    45,
    6,
    'Grant',
    'federal',
    'bi-flower1',
    'gold',
    'Water-smart growing methods for family farms.',
  ),
  agGrant(
    818,
    'Affordable Housing Navigators Program',
    'Hewlett Foundation',
    '$30,000-$180,000',
    'California',
    'Community Development',
    19,
    5,
    'Program',
    'foundation',
    'bi-house',
    'blue',
    'Trains local navigators who connect residents to housing support.',
  ),
  agGrant(
    819,
    'Community Parks Renewal Fund',
    'California Parks Alliance',
    '$20,000-$120,000',
    'California',
    'Community Development',
    38,
    11,
    'Grant',
    'foundation',
    'bi-tree',
    'teal',
    'Renews neighborhood parks and shared public spaces.',
  ),
  agGrant(
    820,
    'Rolling Climate Action Awards',
    'Patagonia Environmental Grants',
    '$10,000-$50,000',
    'California',
    'Environment & Climate',
    null,
    9,
    'Grant',
    'foundation',
    'bi-tree',
    'green',
    'Grassroots groups protecting land, water and wildlife can apply any time.',
  ),

  /* ---------- Texas ---------- */
  agGrant(
    821,
    'Panhandle Farm-to-Market Grant',
    'USDA Rural Development',
    '$25,000-$220,000',
    'Texas',
    'Agriculture Food & Nutrition',
    17,
    2,
    'Grant',
    'federal',
    'bi-flower1',
    'gold',
    'Connects Texas growers with school and grocery buyers.',
    true,
  ),
  agGrant(
    822,
    'Urban Food Forest Initiative',
    'Texas Food Alliance',
    '$10,000-$80,000',
    'Texas',
    'Agriculture Food & Nutrition',
    33,
    7,
    'Program',
    'foundation',
    'bi-fire',
    'orange',
    'Plants community food forests in underserved neighborhoods.',
  ),
  agGrant(
    823,
    'Flood Recovery Community Grant',
    'Texas Rebuild Fund',
    '$50,000-$500,000',
    'Texas',
    'Community Development',
    14,
    1,
    'Grant',
    'foundation',
    'bi-shield-check',
    'indigo',
    'Helps communities rebuild after floods and severe storms.',
    true,
  ),
  agGrant(
    824,
    'Border Communities Education Hub',
    'Kresge Foundation',
    '$30,000-$200,000',
    'Texas',
    'Community Development',
    52,
    10,
    'Program',
    'foundation',
    'bi-bank',
    'slate',
    'Community hubs offering adult education and job services.',
  ),
  agGrant(
    825,
    'Texas Women Founders Fund',
    'Amber Grant Foundation',
    '$10,000-$50,000',
    'Texas',
    'Small Business & Entrepreneurship',
    23,
    3,
    'Grant',
    'foundation',
    'bi-bullseye',
    'pink',
    'Helps women-owned ventures launch and grow.',
  ),
  agGrant(
    826,
    'Gulf Wind & Solar Pilot Grant',
    'U.S. Department of Energy',
    '$100,000-$800,000',
    'Texas',
    'Environment & Climate',
    66,
    6,
    'Grant',
    'federal',
    'bi-lightning-charge',
    'gold',
    'Pilots clean energy projects owned by local communities.',
  ),
  agGrant(
    827,
    'Hill Country Water Protection Grant',
    'Environmental Protection Agency',
    '$60,000-$350,000',
    'Texas',
    'Environment & Climate',
    40,
    13,
    'Grant',
    'federal',
    'bi-droplet',
    'blue',
    'Protects aquifers and rivers through community-led restoration.',
  ),
  agGrant(
    828,
    'Prairie Habitat Conservation Program',
    'Natural Resources Conservation Service',
    '$30,000-$280,000',
    'Texas',
    'Biodiversity',
    58,
    8,
    'Program',
    'federal',
    'bi-tree',
    'green',
    'Cost-share support for landowners restoring native prairie.',
  ),
  agGrant(
    829,
    'Rural Main Street Business Grant',
    'Walmart Foundation',
    '$5,000-$40,000',
    'Texas',
    'Small Business & Entrepreneurship',
    29,
    4,
    'Grant',
    'foundation',
    'bi-shop',
    'teal',
    'Supports local producers and shops in small Texas towns.',
  ),
  agGrant(
    830,
    'Open Call: Wildlife Corridors',
    'Wildlife Conservation Society',
    '$15,000-$90,000',
    'Texas',
    'Biodiversity',
    null,
    12,
    'Program',
    'foundation',
    'bi-globe',
    'green',
    'Rolling funding for projects that connect wildlife habitats.',
  ),

  /* ---------- Dusre states (alert state filter test ke liye) ---------- */
  agGrant(
    831,
    'Rocky Mountain Watershed Grant',
    'Environmental Protection Agency',
    '$50,000-$300,000',
    'Colorado',
    'Environment & Climate',
    36,
    3,
    'Grant',
    'federal',
    'bi-droplet',
    'blue',
    'Protects mountain watersheds through community-led restoration.',
  ),
  agGrant(
    832,
    'Ohio Neighborhood Revival Fund',
    'Kresge Foundation',
    '$25,000-$150,000',
    'Ohio',
    'Community Development',
    22,
    5,
    'Grant',
    'foundation',
    'bi-house',
    'blue',
    'Funds resident-led projects that renew parks and storefronts.',
  ),
  agGrant(
    833,
    'Montana Ranch Sustainability Grant',
    'USDA National Institute of Food and Agriculture',
    '$30,000-$200,000',
    'Montana',
    'Agriculture Food & Nutrition',
    44,
    9,
    'Grant',
    'federal',
    'bi-flower1',
    'gold',
    'Supports sustainable grazing and soil health on family ranches.',
  ),
];
/* =====================================================
   28. UPDATE PROFILE page ka data
   ===================================================== */
export const PROFILE_SECTIONS: ProfileSection[] = [
  {
    key: 'personal',
    id: 'pf-s-personal',
    label: 'Personal details',
    title: 'Personal details',
    subtitle: 'This is how we address you and where we send grant alerts.',
  },
  {
    key: 'org',
    id: 'pf-s-org',
    label: 'Organization',
    title: 'Organization',
    subtitle: 'Helps us show grants you are actually eligible for.',
  },
  {
    key: 'address',
    id: 'pf-s-addr',
    label: 'Address',
    title: 'Address',
    subtitle: 'Used on invoices and for location-based grants.',
  },
  {
    key: 'interests',
    id: 'pf-s-int',
    label: 'Funding interests',
    title: 'Funding interests',
    subtitle: 'Pick the areas you want in your grant feed. Choose at least one.',
  },
  {
    key: 'notifications',
    id: 'pf-s-note',
    label: 'Notifications',
    title: 'Notifications',
    subtitle: 'Choose what reaches your inbox.',
  },
];

// Hero ke neeche ke badges (real app me membership API se aayenge)
export const PROFILE_BADGES: ProfileBadge[] = [
  { label: 'Active member', ok: true },
  { label: 'Professional plan' },
  { label: 'Renews Dec 31, 2026' },
];

export const PROFILE_BIO_MAX = 240;
export const PROFILE_MIN_INTERESTS = 3; // strength ring me itne interests tak count hote hain
export const PROFILE_PHOTO_MAX_MB = 1.5;

export const PROFILE_ORG_TYPES: string[] = [
  'Nonprofit / NGO (501(c)(3))',
  'Community-based organization',
  'Faith-based organization',
  'Small business',
  'Educational institution',
  'Individual / Independent',
];

export const PROFILE_BUDGETS: string[] = [
  'Under $100K',
  '$100K – $500K',
  '$500K – $2M',
  'Above $2M',
];

export const PROFILE_STATES: string[] = [
  'California',
  'Florida',
  'Illinois',
  'Massachusetts',
  'New York',
  'Texas',
  'Virginia',
  'Washington',
  'District of Columbia',
];

export const PROFILE_COUNTRIES: string[] = ['United States', 'Canada', 'India', 'United Kingdom'];

export const PROFILE_AREAS: string[] = [
  'Education',
  'Health & Wellness',
  'Women & Girls',
  'Children & Youth',
  'Environment & Climate',
  'Community Development',
  'Arts & Culture',
  'Disaster Relief',
  'Agriculture',
  'Technology & Innovation',
  'Human Rights',
  'Housing',
];

export const PROFILE_NOTIFICATIONS: ProfileNotifOption[] = [
  {
    key: 'newGrants',
    title: 'New grants in my areas',
    sub: 'A digest whenever matching grants are added',
  },
  {
    key: 'deadlines',
    title: 'Deadline reminders',
    sub: '7 days and 1 day before a saved grant closes',
  },
  { key: 'webinars', title: 'Webinars and courses', sub: 'New training sessions and recordings' },
  { key: 'product', title: 'Product updates', sub: 'New features and membership news' },
];

// Real app me ye user ki profile API se aayegi
export const MOCK_PROFILE: ProfileData = {
  name: 'Vinay KD',
  role: 'Program Director',
  email: 'vinay.kd@hopebridge.org',
  phone: '+1 415 555 0142',
  bio: 'I lead community education programs and apply for federal and foundation grants to expand them.',
  org: 'Hope Bridge Foundation',
  orgType: 'Nonprofit / NGO (501(c)(3))',
  budget: '$500K – $2M',
  web: 'https://www.hopebridge.org',
  address: '221 Mission Street, Suite 400',
  city: 'San Francisco',
  zip: '94105',
  state: 'California',
  country: 'United States',
  interests: ['Education', 'Children & Youth', 'Community Development'],
  notifications: { newGrants: true, deadlines: true, webinars: false, product: true },
  photo: '',
};

/* =====================================================
   29. UPDATE PAYMENT DETAILS page ka data
   ===================================================== */

// Production me: backend Stripe Customer Portal / Checkout (setup mode) session
// banata hai aur uska URL yahan aata hai. Khali hai to page DEMO mode me chalta hai.
export const PAYMENT_STRIPE_URL = '';

export const PAYMENT_DEMO_DELAY = 1400; // demo me Stripe se "wapas aane" ka time (ms)

// Real app me ye user ki card info (brand, last4, expiry) API se aayegi
export const MOCK_PAYMENT_CARD: PaymentCard = {
  brand: 'Visa',
  last4: '4242',
  exp: '08/27',
  updatedOn: '2026-03-12',
};

// Demo me Stripe se wapas aane par ye naya card dikhega
export const MOCK_PAYMENT_NEW_CARD: Omit<PaymentCard, 'updatedOn'> = {
  brand: 'Mastercard',
  last4: '4444',
  exp: '11/28',
};

export const MOCK_PAYMENT_PLAN: PaymentPlanInfo = {
  plan: 'Professional membership',
  nextRenewal: '2026-12-31',
  autopay: true,
};

export const PAYMENT_PAGE_TEXT: PaymentPageText = {
  title: 'Update payment details',
  subtitle: 'Manage the card we use for your membership renewal.',
  cardTitle: 'Card on file',
  autopayOn: 'Autopay on',
  autopayOff: 'Autopay off',
  holderLabel: 'Card holder',
  expiresLabel: 'Expires',
  planLabel: 'Plan',
  renewalLabel: 'Next renewal',
  receiptsLabel: 'Receipts sent to',
  updatedLabel: 'Card last updated',
  updateBtn: 'Update your card',
  note: 'You will move to Stripe’s secure page. GrantsforUS never sees your card number.',
  howTitle: 'How it works',
  steps: [
    {
      title: 'Select Update your card',
      text: 'We confirm, then open Stripe in a secure page.',
    },
    {
      title: 'Enter your new card on Stripe',
      text: 'Your old card stays active until the new one is accepted.',
    },
    {
      title: 'Come back here',
      text: 'You will see the new card on this page.',
    },
  ],
  secTitle: 'Card details stay with Stripe',
  secText:
    'Stripe is PCI DSS Level 1 certified. We only keep the card brand, last four digits and expiry date.',
  invoicesLink: 'View my invoices',
  dialogTitle: 'Continue to Stripe?',
  dialogText:
    'You will leave GrantsforUS to update your card on Stripe’s secure page. Your membership stays active while you do this.',
  dialogNo: 'Not now',
  dialogGo: 'Continue to Stripe',
  dialogGoing: 'Opening Stripe',
  toastUpdated: 'Card updated',
};

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_STRONG_LENGTH = 12;
export const PASSWORD_RESET_COOLDOWN = 30;
export const PASSWORD_TOAST_MS = 3000;

// Strength meter ke labels (index 0 = kuch type nahi kiya)
export const PASSWORD_STRENGTH_LABELS: string[] = [
  'Enter a new password',
  'Weak',
  'Fair',
  'Good',
  'Strong',
];

export const PASSWORD_FIELDS: PasswordFieldConfig[] = [
  { key: 'current', label: 'Current password', autocomplete: 'current-password' },
  { key: 'next', label: 'New password', autocomplete: 'new-password' },
  { key: 'confirm', label: 'Confirm new password', autocomplete: 'new-password' },
];

export const PASSWORD_RULES: PasswordRule[] = [
  { key: 'len', label: 'At least 8 characters' },
  { key: 'case', label: 'Upper and lower case letters' },
  { key: 'num', label: 'At least one number' },
  { key: 'sym', label: 'At least one symbol, like ! or #' },
  { key: 'diff', label: 'Different from your current password' },
];

// Real app me ye user ki info API se aayegi
export const MOCK_PASSWORD_INFO: PasswordInfo = {
  lastChanged: '',
  email: '',
};

export const PASSWORD_PAGE_TEXT: PasswordPageText = {
  title: 'Change password',
  subtitle: 'Choose a password you do not use anywhere else. All fields are required.',
  forgotBtn: 'Forgot your current password?',
  capsText: 'Caps Lock is on',
  saveBtn: 'Update password',
  savingBtn: 'Updating',
  lastChangedLabel: 'Last changed',
  neverChanged: 'Never',
  rulesTitle: 'Your new password needs',
  tipsTitle: 'Staying safe',
  sessionError: 'Your session has expired. Please sign in again.',
  tips: [
    'Three or four random words, like a short sentence, is easier to remember and harder to guess than a clever single word.',
    'GrantsforUS will never ask for your password by email or chat.',
  ],
  mismatch: 'Passwords do not match.',
  match: 'Passwords match.',
  genericError: 'Could not update your password. Try again.',
  toastDone: 'Password updated.',
  fpTitle: 'Reset your password by email',
  fpTextBefore: 'If you cannot remember your current password, we will email a reset link to',
  fpTextAfter:
    '. The link works for 30 minutes and lets you choose a new password without this form.',
  fpSentTitle: 'Check your inbox',
  fpSentBefore: 'We sent a reset link to',
  fpSentAfter: '. If it has not arrived in a few minutes, look in your spam folder.',
  fpCancel: 'Cancel',
  fpSend: 'Send reset link',
  fpSending: 'Sending',
  fpResend: 'Resend link',
  fpResendIn: 'Resend in',
  fpDone: 'Done',
  fpError: 'Could not send the link. Try again in a moment.',
  currentRequired: 'Enter your current password.',
  rulesNotMet: 'Your new password does not meet all the requirements listed on the right.',
  confirmRequired: 'Confirm your new password.',
  signOutTitle: 'Sign out of other devices',
  signOutSub: 'You will be logged out everywhere else after changing your password.',
};

/* =====================================================
   mock-data.ts ke ekdum END me ye paste karo
   Imports me add karo: SampleProposal, SampleProposalPageText, SampleProposalTagColor
   (Route/title/crumb ki lines neeche comment me hain)
   ===================================================== */

/* =====================================================
   31. SAMPLE PROPOSALS page ka data
   ===================================================== */
export const SP_PAGE_SIZE = 15;

// Card par proposal ka details page (details page banne par route yahin se badal dena)
export const SP_ROUTE_DETAIL = '/sample-proposal';

// Pills ki row me ye areas dikhte hain, baaki sab "More" menu me jaate hain
export const SP_MAIN_AREAS: string[] = [
  'Environment',
  'Education',
  'Health',
  'Community Development',
  'Human Rights',
  'Agriculture',
  'Technology',
  'Economic Development',
  'Energy',
];

// Generated book cover ke beech ka icon (bootstrap icon). Naya area aaye to yahan ek line add karo
export const SP_AREA_ICONS: Record<string, string> = {
  Environment: 'bi-tree',
  Education: 'bi-mortarboard',
  Health: 'bi-heart-pulse',
  'Community Development': 'bi-people',
  'Human Rights': 'bi-shield-check',
  Agriculture: 'bi-flower1',
  Technology: 'bi-cpu',
  'Economic Development': 'bi-coin',
  Energy: 'bi-lightning-charge',
  'Water & Sanitation': 'bi-droplet',
  'Disaster Relief': 'bi-exclamation-triangle',
  'Climate Change': 'bi-globe2',
};
export const SP_DEFAULT_ICON = 'bi-journal-text';

// Area tag ke colours (area ke naam se apne aap ek colour chunta hai)
export const SP_TAG_COLORS: SampleProposalTagColor[] = [
  { bg: '#dcfce7', text: '#15803d' },
  { bg: '#fde2ec', text: '#d11a63' },
  { bg: '#fef3c7', text: '#a85a0a' },
  { bg: '#ede9fe', text: '#6d28d9' },
  { bg: '#ffe4e6', text: '#be123c' },
  { bg: '#e0f2fe', text: '#0369a1' },
];

export const SP_PAGE_TEXT: SampleProposalPageText = {
  eyebrow: 'LEARN FROM WINNING GRANT PROPOSALS',
  title: 'Sample Proposals',
  subtitle: 'Explore sample grant proposals to get ideas and guidance for your own applications.',
  tutorialLink: 'Watch video tutorial',
  tutorialUrl: '',
  searchPlaceholder: 'Search proposals by title, keyword...',
  searchAria: 'Search sample proposals',
  areaAll: 'All Areas of Interest',
  areaLabel: 'Areas of Interest',
  selectAll: 'Select All',
  areaSearchPlaceholder: 'Search area of interest',
  areaNothing: 'Nothing found',
  areasSelectedSuffix: 'areas selected',
  pillAll: 'All',
  pillMore: 'More',
  countSingular: 'sample proposal',
  countPlural: 'sample proposals',
  coverTag: 'SAMPLE PROPOSAL',
  coverBrand: 'GrantsforUS',
  pdfLabel: 'PDF',
  pagesLabel: 'Pages',
  updatedLabel: 'Updated:',
  viewBtn: 'View Proposal',
  addToList: 'Download PDF',
  inList: 'In Download List',
  addToListHint: 'Adds to your Download List',
  emptyTitle: 'No sample proposals found',
  emptyText: 'Try a different word or area of interest.',
  emptyBtn: 'Show all proposals',
  prev: 'Previous',
  next: 'Next',
  loading: 'Loading sample proposals...',
};

// Real app me ye list API se aayegi (api.ts me getSampleProposals())
// Cover image chahiye to coverImg me url daalo, nahi to book apne aap ban jaati hai
export const MOCK_SAMPLE_PROPOSALS: SampleProposal[] = [
  {
    id: 1,
    title: 'Clean Mobility Initiatives for Sustainable Communities',
    area: 'Environment',
    subArea: 'Conservation',
    fileSize: '2.3 MB',
    pages: 19,
    updatedOn: '2025-01-15',
    colorFrom: '#1f8a52',
    colorTo: '#0e4a2b',
  },
  {
    id: 2,
    title: 'Community Forest Management Sample Proposal',
    area: 'Environment',
    subArea: 'Conservation',
    fileSize: '3.0 MB',
    pages: 15,
    updatedOn: '2025-01-06',
    colorFrom: '#8a4a22',
    colorTo: '#4d2810',
  },
  {
    id: 3,
    title: 'Safe and Clean Water for Rural Communities',
    area: 'Water & Sanitation',
    subArea: 'Water',
    fileSize: '2.0 MB',
    pages: 20,
    updatedOn: '2024-12-28',
    colorFrom: '#2f78d8',
    colorTo: '#164a9a',
  },
  {
    id: 4,
    title: 'Food Security Programs for Vulnerable Populations',
    area: 'Agriculture',
    subArea: 'Food Security',
    fileSize: '2.7 MB',
    pages: 16,
    updatedOn: '2024-12-19',
    colorFrom: '#4a3fb0',
    colorTo: '#2a2178',
  },
  {
    id: 5,
    title: 'Renewable Energy Projects for Community Resilience',
    area: 'Energy',
    subArea: 'Rural Development',
    fileSize: '1.7 MB',
    pages: 21,
    updatedOn: '2024-12-10',
    colorFrom: '#2b3340',
    colorTo: '#10151d',
  },
  {
    id: 6,
    title: 'Digital Inclusion and Skills Development Initiative',
    area: 'Technology',
    subArea: 'Digital Skills',
    fileSize: '2.4 MB',
    pages: 17,
    updatedOn: '2024-12-01',
    colorFrom: '#5a3d1a',
    colorTo: '#2a1a08',
  },
  {
    id: 7,
    title: 'Infectious Disease Prevention and Awareness Program',
    area: 'Health',
    subArea: 'Public Health',
    fileSize: '3.1 MB',
    pages: 22,
    updatedOn: '2024-11-22',
    colorFrom: '#c01c3a',
    colorTo: '#780f24',
  },
  {
    id: 8,
    title: 'Disaster Risk Reduction for Resilient Communities',
    area: 'Disaster Relief',
    subArea: 'Resilience',
    fileSize: '2.1 MB',
    pages: 18,
    updatedOn: '2024-11-13',
    colorFrom: '#e08a2e',
    colorTo: '#a84f10',
  },
  {
    id: 9,
    title: 'Nature-Based Solutions for Climate Change Adaptation',
    area: 'Climate Change',
    subArea: 'Adaptation',
    fileSize: '2.8 MB',
    pages: 14,
    updatedOn: '2024-11-04',
    colorFrom: '#5a2fa8',
    colorTo: '#341a6c',
  },
  {
    id: 10,
    title: 'Empowering Women through Education and Livelihoods',
    area: 'Education',
    subArea: 'Inclusion',
    fileSize: '1.8 MB',
    pages: 19,
    updatedOn: '2024-10-26',
    colorFrom: '#e08a2e',
    colorTo: '#a84f10',
  },
  {
    id: 11,
    title: 'Strengthening NGO Organizational Capacity',
    area: 'Community Development',
    subArea: 'Capacity Building',
    fileSize: '2.5 MB',
    pages: 15,
    updatedOn: '2024-10-17',
    colorFrom: '#a3189a',
    colorTo: '#5f0b5a',
  },
  {
    id: 12,
    title: 'Sustainable Agriculture and Livelihood Development',
    area: 'Agriculture',
    subArea: 'Food Security',
    fileSize: '3.2 MB',
    pages: 20,
    updatedOn: '2024-10-08',
    colorFrom: '#12807a',
    colorTo: '#0a4a47',
  },
  {
    id: 13,
    title: 'Protecting Human Rights Defenders in Conflict Regions',
    area: 'Human Rights',
    subArea: 'Civic Engagement',
    fileSize: '2.2 MB',
    pages: 16,
    updatedOn: '2024-09-29',
    colorFrom: '#b03a2e',
    colorTo: '#6a1d15',
  },
  {
    id: 14,
    title: 'Microfinance for Women-Led Small Businesses',
    area: 'Economic Development',
    subArea: 'Livelihoods',
    fileSize: '2.9 MB',
    pages: 21,
    updatedOn: '2024-09-20',
    colorFrom: '#1f7a8c',
    colorTo: '#0f4654',
  },
  {
    id: 15,
    title: 'Inclusive Education for Children with Disabilities',
    area: 'Education',
    subArea: 'Inclusion',
    fileSize: '1.9 MB',
    pages: 17,
    updatedOn: '2024-09-11',
    colorFrom: '#2f66dc',
    colorTo: '#1a3c92',
  },
  {
    id: 16,
    title: 'Youth Employment Through Green Skills',
    area: 'Economic Development',
    subArea: 'Livelihoods',
    fileSize: '2.6 MB',
    pages: 22,
    updatedOn: '2024-09-02',
    colorFrom: '#2e8b3a',
    colorTo: '#175120',
  },
];
/* =====================================================
   32. EBOOKS page ka data
   ===================================================== */
export const EB_PAGE_SIZE = 12;

// Card par ebook ka details page (details page banne par route yahin se badal dena)
export const EB_ROUTE_DETAIL = '/ebook';

// Pills ki row me ye areas dikhte hain, baaki sab "More" menu me jaate hain
export const EB_MAIN_AREAS: string[] = [
  'Fundraising',
  'Proposal Writing',
  'Community Development',
  'Education',
  'Environment',
  'Health',
  'Human Rights',
  'Agriculture',
  'Technology',
];

// Generated cover ke beech ka icon (bootstrap icon). Naya area aaye to yahan ek line add karo
export const EB_AREA_ICONS: Record<string, string> = {
  Fundraising: 'bi-cash-coin',
  'Proposal Writing': 'bi-pencil-square',
  'Community Development': 'bi-people',
  Education: 'bi-mortarboard',
  Environment: 'bi-tree',
  Health: 'bi-heart-pulse',
  'Human Rights': 'bi-shield-check',
  Agriculture: 'bi-flower1',
  Technology: 'bi-cpu',
  'Monitoring & Evaluation': 'bi-graph-up-arrow',
  Leadership: 'bi-award',
};
export const EB_DEFAULT_ICON = 'bi-journal-text';

export const EB_PAGE_TEXT: EbookPageText = {
  eyebrow: 'LEARN, WRITE AND FUND BETTER',
  title: 'EBooks',
  subtitle: 'Free guides and handbooks to help you raise funds and run stronger programs.',
  searchPlaceholder: 'Search ebooks by title, keyword...',
  searchAria: 'Search ebooks',
  areaAll: 'All Areas of Interest',
  areaLabel: 'Areas of Interest',
  selectAll: 'Select All',
  areaSearchPlaceholder: 'Search',
  areaNothing: 'Nothing found',
  areasSelectedSuffix: 'areas selected',
  pillAll: 'All',
  pillMore: 'More',
  countSingular: 'ebook',
  countPlural: 'ebooks',
  coverTag: 'EBOOK',
  coverBrand: 'GrantsforUS',
  pdfLabel: 'PDF',
  pagesLabel: 'Pages',
  updatedLabel: 'Updated:',
  viewBtn: 'View eBook',
  downloadBtn: 'Download PDF',
  emptyTitle: 'No ebooks found',
  emptyText: 'Try a different word or area of interest.',
  emptyBtn: 'Show all ebooks',
  loading: 'Loading ebooks...',
};

const eb = (
  id: number,
  title: string,
  area: string,
  subArea: string,
  fileSize: string,
  pages: number,
  updatedOn: string,
  colorFrom: string,
  colorTo: string,
): Ebook => ({ id, title, area, subArea, fileSize, pages, updatedOn, colorFrom, colorTo });

// Real app me ye list API se aayegi (api.ts me getEbooks())
// Cover image chahiye to coverImg, PDF chahiye to pdfUrl daalo
export const MOCK_EBOOKS: Ebook[] = [
  eb(
    1,
    'The NGO Fundraising Handbook',
    'Community Development',
    'Capacity Building',
    '2.3 MB',
    19,
    '2025-01-15',
    '#3f6fd8',
    '#1e3a9a',
  ),
  eb(
    2,
    'Grant Writing Made Simple',
    'Education',
    'Inclusion',
    '3.0 MB',
    15,
    '2025-01-06',
    '#1f8a52',
    '#0e4a2b',
  ),
  eb(
    3,
    'Writing a Winning Logical Framework',
    'Community Development',
    'Capacity Building',
    '2.0 MB',
    20,
    '2024-12-28',
    '#e08a2e',
    '#a84f10',
  ),
  eb(
    4,
    'Climate Funding Playbook for Nonprofits',
    'Environment',
    'Conservation',
    '1.7 MB',
    21,
    '2024-12-10',
    '#c01c3a',
    '#780f24',
  ),
  eb(
    5,
    'Donor Relationship Management Guide',
    'Fundraising',
    'Donor Relations',
    '2.4 MB',
    17,
    '2024-12-02',
    '#5a3d1a',
    '#2a1a08',
  ),
  eb(
    6,
    'Budgeting for Grant Proposals',
    'Proposal Writing',
    'Budgeting',
    '2.1 MB',
    18,
    '2024-11-24',
    '#2f78d8',
    '#164a9a',
  ),
  eb(
    7,
    'Monitoring and Evaluation Essentials',
    'Monitoring & Evaluation',
    'Impact',
    '2.8 MB',
    22,
    '2024-11-15',
    '#4a3fb0',
    '#2a2178',
  ),
  eb(
    8,
    'Digital Fundraising for Small NGOs',
    'Technology',
    'Online Giving',
    '1.9 MB',
    16,
    '2024-11-06',
    '#12807a',
    '#0a4a47',
  ),
  eb(
    9,
    'Community Health Programs Toolkit',
    'Health',
    'Public Health',
    '3.1 MB',
    24,
    '2024-10-28',
    '#b03a2e',
    '#6a1d15',
  ),
  eb(
    10,
    'Storytelling for Grant Success',
    'Proposal Writing',
    'Communication',
    '1.8 MB',
    14,
    '2024-10-19',
    '#a3189a',
    '#5f0b5a',
  ),
  eb(
    11,
    'Human Rights Advocacy Handbook',
    'Human Rights',
    'Advocacy',
    '2.6 MB',
    20,
    '2024-10-10',
    '#2b3340',
    '#10151d',
  ),
  eb(
    12,
    'Sustainable Agriculture Funding Guide',
    'Agriculture',
    'Food Security',
    '2.9 MB',
    19,
    '2024-10-01',
    '#2e8b3a',
    '#175120',
  ),
  eb(
    13,
    'Corporate Partnerships for NGOs',
    'Fundraising',
    'Partnerships',
    '2.2 MB',
    17,
    '2024-09-22',
    '#1f7a8c',
    '#0f4654',
  ),
  eb(
    14,
    'Youth Education Program Design',
    'Education',
    'Youth',
    '2.5 MB',
    21,
    '2024-09-13',
    '#2f66dc',
    '#1a3c92',
  ),
  eb(
    15,
    'Nonprofit Leadership and Governance',
    'Leadership',
    'Governance',
    '2.0 MB',
    16,
    '2024-09-04',
    '#8a4a22',
    '#4d2810',
  ),
  eb(
    16,
    'Crowdfunding for Social Causes',
    'Fundraising',
    'Crowdfunding',
    '1.6 MB',
    13,
    '2024-08-26',
    '#5a2fa8',
    '#341a6c',
  ),
  eb(
    17,
    'Writing a Compelling Concept Note',
    'Proposal Writing',
    'Concept Notes',
    '1.5 MB',
    12,
    '2024-08-17',
    '#e08a2e',
    '#a84f10',
  ),
  eb(
    18,
    'Starting a Nonprofit in the US',
    'Community Development',
    'Compliance',
    '3.2 MB',
    26,
    '2024-08-08',
    '#3f6fd8',
    '#1e3a9a',
  ),
];

/* =====================================================
   33. TRAINING VIDEOS page ka data
   ===================================================== */
export const TV_PAGE_SIZE = 8;

// Popup me "Related" ke kitne buttons dikhane hain, aur unka title kitne akshar tak
export const TV_RELATED_COUNT = 3;
export const TV_RELATED_TITLE_MAX = 34;

export const TV_SORT_OPTIONS: TrainingVideoSortOption[] = [
  { key: 'newest', label: 'Newest first' },
  { key: 'az', label: 'Title A–Z' },
  { key: 'shortest', label: 'Shortest first' },
];

// Area of interest + card ke thumbnail ka gradient. Naya area chahiye? Bas yahan ek line add karo
export const TV_CATEGORIES: TrainingVideoCategory[] = [
  { name: 'NGO Management', colorFrom: '#1d4f91', colorTo: '#3b82c4' },
  { name: 'Fundraising Planning and Strategies', colorFrom: '#0f766e', colorTo: '#2fa89a' },
  { name: 'Proposal Writing', colorFrom: '#7c3a9e', colorTo: '#b06bd0' },
  { name: 'Monitoring and Evaluation', colorFrom: '#b45309', colorTo: '#e0922f' },
  { name: 'Digital Fundraising', colorFrom: '#be185d', colorTo: '#e8649a' },
  { name: 'Grant Management', colorFrom: '#334155', colorTo: '#64809e' },
];

// Attachment na ho to har video me ye dikhenge. url me real PDF ka link daalna
export const TV_DEFAULT_ATTACHMENTS: TrainingVideoAttachment[] = [
  { name: 'Presentation slides (PDF)', url: '#' },
  { name: 'Webinar notes (PDF)', url: '#' },
];

export const TV_PAGE_TEXT: TrainingVideoPageText = {
  eyebrow: 'LEARN FROM EXPERT TRAINERS',
  title: 'Training Videos',
  subtitle:
    'Watch recorded webinars on fundraising, strategy and NGO management, led by industry experts.',
  areaAll: 'All Areas of Interest',
  areaLabel: 'Areas of Interest',
  searchLabel: 'Search',
  searchPlaceholder: 'Search videos or presenters...',
  searchAria: 'Search training videos',
  searchBtn: 'Search',
  resetBtn: 'Reset',
  pillAll: 'All videos',
  sortLabel: 'Sort',
  showingLabel: 'Showing',
  ofLabel: 'of',
  countSingular: 'video',
  countPlural: 'videos',
  minutesUnit: 'min',
  playAria: 'Play',
  emptyTitle: 'No videos found',
  emptyText: 'Try a different keyword or reset the filters.',
  prev: '‹ Prev',
  next: 'Next ›',
  modalTitlePrefix: 'Webinar Recording - ',
  descriptionTemplate:
    'This recorded webinar explores practical strategies, real examples and tools on {category}. Participants will learn how to apply these ideas in their own organisation and build stronger, more sustainable programmes.',
  defaultRole: 'The Trainer',
  attachmentsTitle: 'Download Attachment(s)',
  closeBtn: 'Close',
  favAria: 'Add to favorites',
  videoErrorTitle: 'Video could not be loaded',
  videoErrorText: 'Check the link or try again in a moment.',
};

// Real app me trainers API se aayenge. photo me real image ka url daalo
export const TV_PRESENTERS: TrainingVideoPresenter[] = [
  {
    name: 'Cheryl Hooper',
    role: 'The Trainer',
    bio: "Cheryl Hooper is a multi-skilled Senior Director with 20 years' experience & skills in fundraising, strategic planning, & capacity building for UK & international NGOs, especially in Sub-Saharan Africa. A skilled grant writer, with successful multi-year proposals for UKAID, USAID, Comic Relief & other strategic funders, she supports NGOs with fundraising, strategic development, mentoring, & capacity building in all functions & countries across the world.",
    photo: '',
  },
  {
    name: 'Dr Christopher A. Johnson',
    role: 'The Trainer',
    bio: 'Dr Christopher A. Johnson is an experienced trainer and consultant in monitoring, evaluation and donor engagement. He supports NGOs to measure their impact, build stronger programmes and communicate results to funders.',
    photo: '',
  },
  {
    name: "Claire O'Donnell",
    role: 'The Trainer',
    bio: "Claire O'Donnell is a fundraising and communications specialist who helps small and growing NGOs tell their story, build supporter relationships and diversify their income.",
    photo: '',
  },
  {
    name: 'MSc. Daniel Gamboa',
    role: 'The Trainer',
    bio: 'Daniel Gamboa is a grants and programme management specialist. He trains NGO teams in proposal development, budgeting and compliance for institutional donors.',
    photo: '',
  },
];

// Presenter ke naam (neeche videos me bar-bar likhne ki jagah)
const TVP = {
  cheryl: 'Cheryl Hooper',
  chris: 'Dr Christopher A. Johnson',
  claire: "Claire O'Donnell",
  daniel: 'MSc. Daniel Gamboa',
};

// Category ke naam (typo se bachne ke liye)
const TVC = {
  ngo: 'NGO Management',
  fund: 'Fundraising Planning and Strategies',
  prop: 'Proposal Writing',
  me: 'Monitoring and Evaluation',
  digi: 'Digital Fundraising',
  grant: 'Grant Management',
};

// Posted date: 20 Oct 2026 se har video 6 din purana (index ke hisaab se)
const tvDate = (i: number): string =>
  new Date(Date.UTC(2026, 9, 20 - i * 6)).toISOString().slice(0, 10);

// videoUrl me YouTube / Vimeo / .mp4 link daalo. Khali chhodo to demo video chalegi
const tv = (
  i: number,
  title: string,
  category: string,
  presenter: string,
  minutes: number,
  videoUrl = '',
): TrainingVideo => ({
  id: i,
  title,
  category,
  presenter,
  minutes,
  postedOn: tvDate(i),
  videoUrl,
});

// Real app me ye list API se aayegi (api.ts me getTrainingVideos())
// Description / attachments / captions kisi video ke liye alag chahiye to us object me add kar do
export const MOCK_TRAINING_VIDEOS: TrainingVideo[] = [
  tv(
    0,
    'Everything Feels Urgent: How Small NGO Leaders can Make Better Decisions',
    TVC.ngo,
    TVP.cheryl,
    52,
  ),
  tv(1, 'Donor Engagement and Relationship Building', TVC.fund, TVP.chris, 60),
  tv(
    2,
    'Sustainable Small NGO Leadership – How to Avoid Burnout and Grow Your Organization',
    TVC.ngo,
    TVP.cheryl,
    48,
  ),
  tv(
    3,
    'Beginning with the End in Mind: Designing Sustainable NGO Projects from Day One',
    TVC.ngo,
    TVP.cheryl,
    55,
  ),
  tv(
    4,
    'How to Develop your NGO through Good Leadership: Building a Strong Team',
    TVC.ngo,
    TVP.cheryl,
    45,
  ),
  tv(5, 'Winning Donor Confidence: Building a Powerful Case for Support', TVC.fund, TVP.cheryl, 58),
  tv(6, '10 Proposal Mistakes That Cause Grant Rejections', TVC.prop, TVP.claire, 50),
  tv(7, 'Storytelling for Greater Engagement and Donations', TVC.fund, TVP.daniel, 47),
  tv(8, 'Writing a Logframe Funders Understand', TVC.prop, TVP.claire, 62),
  tv(9, 'Measuring Impact on a Small Budget', TVC.me, TVP.chris, 54),
  tv(10, 'Social Media Fundraising that Works', TVC.digi, TVP.daniel, 40),
  tv(11, 'Managing Your First Large Grant', TVC.grant, TVP.chris, 65),
  tv(12, 'Building a Theory of Change', TVC.me, TVP.claire, 57),
  tv(13, 'Crowdfunding for NGOs: A Practical Guide', TVC.digi, TVP.daniel, 44),
  tv(14, 'Budgeting for Proposals: Costs Funders Accept', TVC.prop, TVP.claire, 51),
  tv(15, 'Grant Reporting Without the Stress', TVC.grant, TVP.chris, 46),
  tv(16, 'Major Donor Strategy for Small Teams', TVC.fund, TVP.cheryl, 59),
  tv(17, 'Board Governance and Accountability', TVC.ngo, TVP.chris, 53),
  tv(18, 'Email Campaigns that Raise Money', TVC.digi, TVP.daniel, 38),
  tv(19, 'Data Collection Tools for Field Teams', TVC.me, TVP.claire, 49),
  tv(20, 'Writing a Winning Executive Summary', TVC.prop, TVP.claire, 42),
  tv(21, 'Compliance and Audits for Grant Recipients', TVC.grant, TVP.chris, 56),
  tv(22, 'Planning an Annual Fundraising Calendar', TVC.fund, TVP.cheryl, 50),
  tv(23, 'Remote Team Management for NGOs', TVC.ngo, TVP.cheryl, 43),
];
/* =====================================================
   mock-data.ts ke ekdum END me ye paste karo
   Imports me add karo:
   Article, ArticleAuthor, ArticleBody, ArticleCategory, ArticleCategoryKey,
   ArticleDetailText, ArticlePageText, ArticleSortOption, ArticleStat
   (fromToday upar already bana hua hai)
   ===================================================== */

/* =====================================================
   34. ARTICLES page ka data
   ===================================================== */
export const ARTICLE_DEFAULT_PAGE_SIZE = 15;
export const ARTICLE_FEATURED_COUNT = 3;
export const ARTICLE_FIRST_PAGE_GRID = 10;

// Card / details page ka route (details = /article/:id)
export const ARTICLE_ROUTE_DETAIL = '/article';
export const ARTICLE_ROUTE_LIST = '/articles';
export const ARTICLE_ROUTE_SEARCH = '/advanced-search';
export const ROUTE_PARENTS: Record<string, string> = {
  [ARTICLE_ROUTE_DETAIL]: ARTICLE_ROUTE_LIST,
};

export const ARTICLE_SORT_OPTIONS: ArticleSortOption[] = [
  { key: 'newest', label: 'Latest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'az', label: 'Title A–Z' },
  { key: 'quick', label: 'Quickest read' },
];

// Naya topic chahiye? Bas yahan ek object add karo (aur datatype me ArticleCategoryKey me naam)
export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  {
    key: 'all',
    label: 'All articles',
    icon: 'bi-globe2',
    color: '#2a5b9d',
    tint: '#e8f0fa',
    from: '#3b82c4',
    to: '#1f4f8b',
    blurb: '',
  },
  {
    key: 'alerts',
    label: 'Grant alerts',
    icon: 'bi-bell',
    color: '#2a5b9d',
    tint: '#e8f0fa',
    from: '#3b82c4',
    to: '#1f4f8b',
    blurb:
      'Fresh calls for applications are now open, with eligibility, award sizes and deadlines summarised in one place.',
  },
  {
    key: 'proposal',
    label: 'Proposal writing',
    icon: 'bi-file-earmark-text',
    color: '#15803d',
    tint: '#e6f4ea',
    from: '#22a37f',
    to: '#0f6f55',
    blurb:
      'A practical walkthrough with templates and examples to help you structure a stronger, funder-ready proposal.',
  },
  {
    key: 'regional',
    label: 'Regional focus',
    icon: 'bi-geo-alt',
    color: '#7c3aed',
    tint: '#efe9fb',
    from: '#8b5cc9',
    to: '#5b2f9a',
    blurb:
      'A curated look at donors funding projects in this region, including what they prioritise and how to apply.',
  },
  {
    key: 'thematic',
    label: 'Thematic funds',
    icon: 'bi-flower1',
    color: '#c2410c',
    tint: '#fdeee3',
    from: '#e08a3c',
    to: '#b4570f',
    blurb:
      'Explore active programmes for this theme, from small seed grants to multi-year institutional funding.',
  },
  {
    key: 'tips',
    label: 'Tips & guides',
    icon: 'bi-lightbulb',
    color: '#a16207',
    tint: '#fdf3d6',
    from: '#e0a825',
    to: '#b27a0c',
    blurb:
      'Simple, tested advice from our team to help you avoid common mistakes and work more confidently.',
  },
  {
    key: 'stories',
    label: 'Success stories',
    icon: 'bi-star',
    color: '#be185d',
    tint: '#fce7f1',
    from: '#d9669a',
    to: '#9c2f65',
    blurb:
      'Read how organisations like yours secured funding, and what they would do differently next time.',
  },
];

// Hero ke neeche ke 3 stats. {count} = articles ki ginti, {topics} = topics ki ginti
export const ARTICLE_STATS: ArticleStat[] = [
  {
    icon: 'bi-file-earmark-text',
    title: '{count} Articles',
    sub: 'Guides, news and stories',
    color: '#2a5b9d',
    tint: '#e8f0fa',
  },
  {
    icon: 'bi-flower1',
    title: '{topics} Topics',
    sub: 'From grants to success stories',
    color: '#15803d',
    tint: '#e6f4ea',
  },
  {
    icon: 'bi-bell',
    title: 'Updated weekly',
    sub: 'New articles every week',
    color: '#c2410c',
    tint: '#fdeee3',
  },
];

export const ARTICLE_PAGE_TEXT: ArticlePageText = {
  eyebrow: 'RESOURCES',
  resetBtn: 'Reset',
  showingLabel: 'Showing',
  ofLabel: 'of',
  countSingular: 'article',
  countPlural: 'articles',
  title: 'Articles',
  subtitle:
    'Insights, guides and updates to help you find funding, build capacity and create greater impact.',
  searchPlaceholder: 'Search articles, topics, keywords...',
  searchAria: 'Search articles',
  listTitle: 'Latest Articles',
  sortLabel: 'Sort by',
  showLabel: 'Show',
  perPageSuffix: 'articles per page',
  pageOf: 'Page {p} of {t}',
  featuredTag: 'Featured',
  minRead: 'min read',
  emptyText: 'No articles match your search. Try another keyword or topic.',
  favAria: 'Add to favorites',
  loading: 'Loading articles...',
  prevAria: 'Previous page',
  nextAria: 'Next page',
};

export const ARTICLE_DETAIL_TEXT: ArticleDetailText = {
  backBtn: 'All articles',
  keyTitle: 'Key takeaways',
  tocTitle: 'In this article',
  actionsTitle: 'Save and share',
  favBtn: 'Add to favorites',
  favBtnOn: 'Saved to favorites',
  copyBtn: 'Copy link',
  printBtn: 'Print or save as PDF',
  moreTitle: 'More to read',
  grantsTitle: 'Grants worth a look',
  grantsIntro:
    'A few open calls related to this topic. Check each guideline before you plan your application.',
  closes: 'Closes',
  checklistTitle: 'Before you apply',
  readyText: '{n} of {total} ready',
  allReady: 'All done, you are ready to apply',
  ctaTitle: 'Find grants that match your work',
  ctaText: 'Filter thousands of opportunities by issue area, location and deadline.',
  ctaBtn: 'Open Advanced Search',
  writtenBy: 'Written by',
  newer: 'Newer article',
  older: 'Older article',
  atNewest: 'You are at the newest',
  atOldest: 'You are at the oldest',
  minRead: 'min read',
  linkCopied: 'Link copied',
  copyFailed: 'Could not copy the link',
  loading: 'Loading article...',
  notFoundTitle: 'Article not found',
  notFoundText: 'This article may have been moved or removed.',
};

export const ARTICLE_AUTHORS: ArticleAuthor[] = [];

// Har category ka default article body. Kisi article ka apna body chahiye to mkArticle ke baad override kar do
// (Real app me ye poora body API se aayega)
export const ARTICLE_BODIES: Record<ArticleCategoryKey, ArticleBody> = {
  alerts: {
    lead: 'Fresh calls for applications open every week. Here is how to read them quickly, decide what deserves your time and keep your pipeline moving.',
    keyTakeaways: [
      'Check eligibility before anything else',
      'Work backwards from the deadline',
      'Keep a shortlist of three to five calls',
    ],
    sections: [
      {
        heading: 'What is open right now',
        text: 'Most calls share the same core details: who can apply, the award range and the closing date. Scan those three first and set everything else aside until a call passes the test.',
      },
      {
        heading: 'How to judge fit in five minutes',
        text: 'Match the funder’s stated priorities to one programme you already run. If you have to stretch your work to fit, the call is probably not for you.',
      },
      {
        heading: 'Build a calm application calendar',
        text: 'Add every deadline to a shared calendar two weeks early. That buffer is where letters of support, budgets and final reviews get done.',
      },
    ],
    quote: 'A good call is one you can answer with work you already do.',
    checklist: [
      'Eligibility confirmed in writing',
      'Award size fits your budget',
      'Deadline added with a two-week buffer',
      'Two people have read the guidelines',
    ],
  },
  proposal: {
    lead: 'A strong proposal is easy to score. This guide shows how to structure each section so reviewers find what they need without hunting for it.',
    keyTakeaways: [
      'Answer the funder’s question, not yours',
      'Make the budget tell the same story',
      'Use plain language throughout',
    ],
    sections: [
      {
        heading: 'Start with the need',
        text: 'Open with one clear problem, who it affects and the evidence that it is real. Reviewers read dozens of proposals, so the need should be understood in the first paragraph.',
      },
      {
        heading: 'Show a simple path to results',
        text: 'Link every activity to an outcome and every outcome to a way of measuring it. A short logic model often does this better than three pages of text.',
      },
      {
        heading: 'Close the loop in the budget',
        text: 'Each major cost should map to an activity you described. When the narrative and budget match, reviewers trust both.',
      },
    ],
    quote:
      'If a reviewer can summarise your proposal in one sentence, you have already won half the argument.',
    checklist: [
      'Need statement backed by data',
      'Every activity linked to an outcome',
      'Budget matches the narrative',
      'Final read for plain language',
    ],
  },
  regional: {
    lead: 'Funding rarely follows borders by accident. Knowing what donors in a region prioritise helps you apply where your work is genuinely a fit.',
    keyTakeaways: [
      'Regional donors have distinct priorities',
      'Local partners strengthen an application',
      'Check residency and registration rules early',
    ],
    sections: [
      {
        heading: 'What donors in this region fund',
        text: 'Programmes tend to cluster around a few themes each year. Read recent awards to see which themes are active before you draft anything.',
      },
      {
        heading: 'Why local partnerships matter',
        text: 'Many regional funders favour organisations with a trusted local presence. A named partner and a short letter of support can lift a good proposal.',
      },
      {
        heading: 'Rules that catch applicants out',
        text: 'Registration status, in-country operating history and reporting languages vary widely. Confirm them first so you do not lose weeks on an ineligible call.',
      },
    ],
    quote:
      'The best regional applications sound like they were written by someone who lives there.',
    checklist: [
      'Registration status confirmed',
      'Local partner identified',
      'Recent awards reviewed',
      'Reporting language checked',
    ],
  },
  thematic: {
    lead: 'Thematic funds back one cause for several years. If your work sits inside that cause, they can be the most stable income you apply for.',
    keyTakeaways: [
      'Thematic funds are multi-year by design',
      'Fit to the theme beats fit to the funder',
      'Smaller seed grants can open the door',
    ],
    sections: [
      {
        heading: 'How thematic funds differ',
        text: 'Instead of a general mission, these funds commit to a single issue and publish a strategy for it. Your proposal should quote that strategy back in your own words.',
      },
      {
        heading: 'Start small to build a track record',
        text: 'Many funds run seed grants alongside larger awards. A well-reported small grant is the strongest case for a bigger one next round.',
      },
      {
        heading: 'Plan for reporting from day one',
        text: 'Multi-year funding comes with learning questions and interim reports. Decide how you will collect the evidence before the first month ends.',
      },
    ],
    quote: 'Fit to the theme matters more than the size of your organisation.',
    checklist: [
      'Fund strategy read in full',
      'Project mapped to the theme',
      'Seed grant option checked',
      'Reporting plan drafted',
    ],
  },
  tips: {
    lead: 'Most rejected applications fail for simple reasons. These tested habits from our team help you avoid them and apply with more confidence.',
    keyTakeaways: [
      'Read the guidelines twice, then once more',
      'Ask the funder a question early',
      'Leave time for a fresh pair of eyes',
    ],
    sections: [
      {
        heading: 'Read like a reviewer',
        text: 'Print the scoring criteria and mark where your draft answers each one. Gaps show up quickly when you do this before submitting, not after.',
      },
      {
        heading: 'Talk to the programme officer',
        text: 'A short, specific email can save you from applying to the wrong call. Most officers are glad to confirm fit in a sentence or two.',
      },
      {
        heading: 'Build in a review day',
        text: 'Finish the draft three days early and ask someone outside your team to read it. If they cannot explain your project back to you, rewrite that part.',
      },
    ],
    quote: 'Clarity is not decoration. It is the reason a reviewer keeps reading.',
    checklist: [
      'Scoring criteria mapped to draft',
      'Question sent to programme officer',
      'Outside reader booked',
      'Attachments checked against the list',
    ],
  },
  stories: {
    lead: 'Behind every funded project is a team that learned something along the way. Here is what they did, and what they would change next time.',
    keyTakeaways: [
      'Funding came from preparation, not luck',
      'Relationships mattered more than the first draft',
      'Every rejection taught the team something',
    ],
    sections: [
      {
        heading: 'Where the journey started',
        text: 'The team began with a small, well-documented pilot rather than a big idea. That evidence became the centre of every later application.',
      },
      {
        heading: 'The turning point',
        text: 'A conversation with a programme officer reshaped the proposal. Listening for what the funder valued helped them reframe the same work.',
      },
      {
        heading: 'What they would do differently',
        text: 'They would start building relationships a year earlier and keep a simple record of results from the very first month.',
      },
    ],
    quote: 'We did not need a better idea. We needed better proof of the one we had.',
    checklist: [
      'Pilot results written up',
      'One funder conversation booked',
      'Results tracked monthly',
      'Lessons shared with the team',
    ],
  },
};

// Chhota helper: author aur body category se apne aap lag jaate hain
const mkArticle = (
  id: number,
  title: string,
  category: ArticleCategoryKey,
  daysAgo: number,
  extra: Partial<Article> = {},
): Article => ({
  id,
  title,
  category,
  publishedOn: fromToday(-daysAgo),
  readMinutes: 3 + (id % 5),
  author: ARTICLE_AUTHORS[id % ARTICLE_AUTHORS.length],
  body: ARTICLE_BODIES[category],
  ...extra,
});

// Real app me ye list API se aayegi (api.ts me getArticles())
// Cover image chahiye to coverImg, apna summary chahiye to summary, apna body chahiye to body daalo
export const MOCK_ARTICLES: Article[] = [
  mkArticle(1, 'Master Proposal Template for Youth Projects', 'proposal', 3),
  mkArticle(2, "Unlock July's Golden Window: 200+ Grants Up for Grabs", 'alerts', 8),
  mkArticle(3, 'Belgium-Focused Grants: New Calls for Applications', 'regional', 12),
  mkArticle(4, 'Netherlands-Focused Grants: New Calls for Applications', 'regional', 12),
  mkArticle(5, 'Exclusive Funding Opportunities for Central Asia', 'regional', 13),
  mkArticle(6, 'Global Grants for Climate Change Mitigation & Adaptation', 'thematic', 14),
  mkArticle(7, 'Support for Humanitarian Projects: Apply Now', 'thematic', 15),
  mkArticle(8, "Up to $50,000 in Grants for Women's Empowerment", 'thematic', 16),
  mkArticle(9, 'Opportunities for Artists Addressing Social Challenges', 'thematic', 19),
  mkArticle(10, 'Startup & Business Opportunities for South Africa', 'regional', 19),
  mkArticle(11, 'How to Write a Winning Budget Narrative', 'proposal', 23),
  mkArticle(12, 'Ten Mistakes That Sink Grant Applications', 'tips', 26),
  mkArticle(13, 'Education Grants Closing This Month', 'alerts', 29),
  mkArticle(14, 'Health Funding for Community Clinics', 'thematic', 33),
  mkArticle(15, 'Building a Logic Model Funders Trust', 'tips', 36),
  mkArticle(16, 'New Calls for Applications in East Africa', 'regional', 40),
  mkArticle(17, 'Digital Inclusion Grants for Rural Communities', 'thematic', 44),
  mkArticle(18, 'Weekly Roundup: 85 New Grants Added', 'alerts', 47),
  mkArticle(19, 'Writing a Compelling Statement of Need', 'proposal', 51),
  mkArticle(20, 'Funding Opportunities for Latin America', 'regional', 55),
  mkArticle(21, 'How a Small NGO Won Its First $100,000 Grant', 'stories', 60),
  mkArticle(22, "From Pilot to Scale: A Youth Program's Funding Journey", 'stories', 66),
];

export const WEBINAR_DEFAULT_PAGE_SIZE = 15;
export const WEBINAR_FIRST_PAGE_GRID = 10;
export const WEBINAR_PAGE_SIZES = [4, 8, 12];
export const WEBINAR_FEATURED_COUNT = 3; // 1 bada + 2 chhote card (sirf "All" + "Latest first" me)

// Webinar ka session UTC me kis ghante par shuru hota hai (details page ka countdown isi se chalta hai)
export const WEBINAR_START_HOUR_UTC = 11;

// Routes (details = /webinar/:id)
export const WEBINAR_ROUTE_LIST = '/webinars';
export const WEBINAR_ROUTE_DETAIL = '/webinar';
export const WEBINAR_ROUTE_VIDEOS = '/training-videos'; // recording yahin milti hai

export const WEBINAR_SORT_OPTIONS: WebinarSortOption[] = [
  { key: 'newest', label: 'Latest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'az', label: 'Title A–Z' },
  { key: 'shortest', label: 'Shortest first' },
];

export const WEBINAR_STATUS_OPTIONS: WebinarStatusOption[] = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'recorded', label: 'Recorded' },
];

// Naya topic chahiye? Bas yahan ek object add karo (aur datatype me WebinarCategoryKey me naam)
export const WEBINAR_CATEGORIES: WebinarCategory[] = [
  {
    key: 'all',
    label: 'All topics',
    icon: 'bi-camera-video',
    color: '#2a5b9d',
    tint: '#e8f0fa',
    from: '#3b82c4',
    to: '#1f4f8b',
    blurb: '',
  },
  {
    key: 'leadership',
    label: 'Leadership',
    icon: 'bi-people',
    color: '#2a5b9d',
    tint: '#e8f0fa',
    from: '#3b82c4',
    to: '#1f4f8b',
    blurb:
      'Practical frameworks to help NGO leaders make clearer decisions, structure their teams and lead with less stress.',
  },
  {
    key: 'donor',
    label: 'Donor engagement',
    icon: 'bi-heart',
    color: '#be185d',
    tint: '#fce7f1',
    from: '#d9669a',
    to: '#9c2f65',
    blurb:
      'Build stronger, trust-based relationships with donors that lead to long-term support and sustainable growth.',
  },
  {
    key: 'proposal',
    label: 'Proposal writing',
    icon: 'bi-file-earmark-text',
    color: '#15803d',
    tint: '#e6f4ea',
    from: '#22a37f',
    to: '#0f6f55',
    blurb:
      'Step-by-step guidance on writing proposals that are clear, complete and ready for funder review.',
  },
  {
    key: 'design',
    label: 'Project design',
    icon: 'bi-lightbulb',
    color: '#7c3aed',
    tint: '#efe9fb',
    from: '#8b5cc9',
    to: '#5b2f9a',
    blurb:
      'Learn how to design projects with sustainability, clear outcomes and funding in mind from day one.',
  },
  {
    key: 'mne',
    label: 'Monitoring & evaluation',
    icon: 'bi-bar-chart',
    color: '#c2410c',
    tint: '#fdeee3',
    from: '#e08a3c',
    to: '#b4570f',
    blurb:
      'Use monitoring and evaluation to prove results, learn from the work and strengthen your next application.',
  },
  {
    key: 'storytelling',
    label: 'Storytelling',
    icon: 'bi-mic',
    color: '#a16207',
    tint: '#fdf3d6',
    from: '#e0a825',
    to: '#b27a0c',
    blurb:
      "Turn your NGO's stories into persuasive tools for fundraising, advocacy and community engagement.",
  },
];

// Hero ke neeche ke 3 stats. {count} = total webinars, {upcoming} = upcoming webinars
export const WEBINAR_STATS: WebinarStat[] = [
  {
    icon: 'bi-camera-video',
    title: '{count} Webinars',
    sub: 'Live and recorded',
    color: '#2a5b9d',
    tint: '#e8f0fa',
  },
  {
    icon: 'bi-people',
    title: '{upcoming} Upcoming',
    sub: 'Register for free',
    color: '#15803d',
    tint: '#e6f4ea',
  },
  {
    icon: 'bi-file-earmark-play',
    title: 'Recordings',
    sub: 'Watch any time',
    color: '#c2410c',
    tint: '#fdeee3',
  },
];

export const WEBINAR_PAGE_TEXT: WebinarPageText = {
  eyebrow: 'RESOURCES',
  title: 'Webinars',
  subtitle:
    'Live and recorded sessions on fundraising, proposal writing and NGO management, led by experienced trainers.',
  searchPlaceholder: 'Search webinars, topics, keywords...',
  searchAria: 'Search webinars',
  listTitle: 'All Webinars',
  statusAria: 'Status',
  sortLabel: 'Sort by',
  showLabel: 'Show',
  perPageSuffix: 'webinars per page',
  showingLabel: 'Showing',
  ofLabel: 'of',
  countSingular: 'webinar',
  countPlural: 'webinars',
  pageOf: 'Page {p} of {t}',
  tagNext: 'Next webinar',
  tagFeatured: 'Featured',
  upcomingBadge: 'Upcoming',
  recordedBadge: 'Recorded',
  liveBadge: 'Live now',
  minUnit: 'min',
  emptyText: 'No webinars match your filters. Try another topic or clear the search.',
  loading: 'Loading webinars...',
  prevAria: 'Previous page',
  nextAria: 'Next page',
};

export const WEBINAR_DETAIL_TEXT: WebinarDetailText = {
  backBtn: 'All webinars',
  badgeUpcoming: 'Upcoming webinar',
  badgeLive: 'Live now',
  badgeRecorded: 'Recording available',
  postedLabel: 'Posted',
  online: 'Online',
  factDate: 'Date',
  factRecorded: 'Recorded',
  factTime: 'Time',
  factLength: 'Length',
  factFormat: 'Format',
  formatLive: 'Live online webinar',
  formatRecorded: 'On-demand recording',
  yourTime: 'Your time:',
  recordedOn: 'Recorded on',
  minuteSession: 'minute session',
  aimTitle: 'Aim',
  objectivesTitle: 'Webinar objectives',
  subjectsTitle: 'Subjects covered',
  trainerTitle: 'Webinar trainer',
  checklistTitle: 'Before you join',
  checklist: [
    'Add the session to your calendar',
    'Check the time in your own time zone',
    'Note one question for the trainer',
  ],
  readyText: '{n} of {total} ready',
  allReady: 'All done, you are ready to join',
  ctaUpcomingTitle: 'Reserve your place',
  ctaRecordedTitle: 'Watch this session any time',
  ctaRecordedSub: 'The full recording is in Training Videos.',
  btnRegister: 'Register for free',
  btnRegistered: 'You are registered ✓',
  btnWatch: 'Watch recording',
  startsIn: 'Starts in',
  happeningNow: 'Happening now',
  ended: 'This webinar has ended',
  days: 'days',
  hrs: 'hrs',
  min: 'min',
  sec: 'sec',
  addCalendar: 'Add to calendar',
  favBtn: 'Add to favorites',
  favBtnOn: 'Saved to favorites',
  copyBtn: 'Copy link',
  tocTitle: 'On this page',
  moreTitle: 'More webinars',
  newer: 'Newer webinar',
  older: 'Older webinar',
  atNewest: 'You are at the newest',
  atOldest: 'You are at the oldest',
  linkCopied: 'Link copied',
  copyFailed: 'Could not copy the link',
  registered: 'You are registered for this webinar',
  unregistered: 'Registration cancelled',
  loading: 'Loading webinar...',
  notFoundTitle: 'Webinar not found',
  notFoundText: 'This webinar may have been moved or removed.',
};

// Har category ka default aim / objectives / subjects.
// Kisi webinar ka apna chahiye to us webinar me aim / objectives / subjects daal do.
export const WEBINAR_CATEGORY_CONTENT: Record<WebinarCategoryKey, WebinarCategoryContent> = {
  leadership: {
    aim: 'To equip NGO leaders with practical tools to make clearer decisions, build resilient teams and lead sustainably.',
    objectives: [
      'To help leaders prioritise when everything feels urgent.',
      'To strengthen team structures and delegation.',
      'To build habits that prevent burnout and protect long-term impact.',
    ],
    subjects: [
      'Decision-making under pressure',
      'Delegation & team structure',
      'Board and trustee relationships',
      'Managing time and energy',
      'Leading remote and hybrid teams',
      'Building a culture of learning',
    ],
  },
  donor: {
    aim: 'To help NGOs build trust-based relationships with donors that lead to long-term, sustainable support.',
    objectives: [
      'To understand what motivates different types of donors.',
      'To plan communication that keeps donors informed and involved.',
      'To turn first-time funders into repeat supporters.',
    ],
    subjects: [
      'Mapping your donors',
      'Making the case for support',
      'Communicating results',
      'Stewardship and thank-you practice',
      'Handling funder feedback',
      'Planning renewals',
    ],
  },
  proposal: {
    aim: 'To guide participants through writing clear, complete proposals that funders can review and score with confidence.',
    objectives: [
      'To structure each section around the funder’s criteria.',
      'To avoid the most common reasons proposals are rejected.',
      'To align narrative and budget so they tell one story.',
    ],
    subjects: [
      'Reading the guidelines',
      'Needs statement and evidence',
      'Objectives and activities',
      'Budget and justification',
      'Review checklist',
      'Responding to feedback',
    ],
  },
  design: {
    aim: 'To show NGOs how to design projects with clear outcomes, sustainability and funding in mind from day one.',
    objectives: [
      'To define outcomes and indicators early.',
      'To plan resources, risks and partnerships realistically.',
      'To build a project that funders can see through to the end.',
    ],
    subjects: [
      'Problem and stakeholder analysis',
      'Logical frameworks',
      'Work plans and timelines',
      'Risk and assumptions',
      'Sustainability planning',
      'Exit and transition',
    ],
  },
  mne: {
    aim: 'To help NGOs use monitoring and evaluation to prove results, learn from their work and strengthen future applications.',
    objectives: [
      'To choose indicators that funders trust.',
      'To collect and use data without overloading the team.',
      'To report results in a way that builds credibility.',
    ],
    subjects: [
      'Theory of change',
      'Indicators and baselines',
      'Data collection methods',
      'Learning reviews',
      'Reporting to donors',
      'Using results in new proposals',
    ],
  },
  storytelling: {
    aim: 'To teach NGOs how to turn their work into stories that engage supporters, funders and communities.',
    objectives: [
      'To find stories that show real change.',
      'To write short, honest narratives that people remember.',
      'To use stories ethically and with consent.',
    ],
    subjects: [
      'Choosing the right story',
      'Structure of a short case study',
      'Using data with stories',
      'Ethics and consent',
      'Writing for donors',
      'Sharing across channels',
    ],
  },
};

export const WEBINAR_DEFAULT_BODY =
  'Participants will leave with practical steps they can apply in their own organisation straight away, with time set aside for your questions.';

// Real app me trainers API se aayenge. photo me real image ka url daalo
export const WEBINAR_TRAINERS: Record<string, WebinarTrainer> = {
  chris: {
    name: 'Dr. Christopher A. Johnson',
    role: 'Founding Director, Global Entrepreneurial Development Services Limited · Chair, Community Education Academy of Leadership',
    bio: [
      'An award-winning journalist, editor, publisher and business management consultant since the 1980s. He is also a former Commonwealth/Nuffield Cambridge Press Fellow and Management Science Fellow, a certified Commonwealth Youth Worker, holder of an MBA in Marketing Management and a Doctorate in Business Management.',
      'He is renowned for his visiting tutorials in bid writing, business planning, leadership, marketing and organizational development cum capacity building, and supports economic and social policy initiatives in Africa, the Caribbean, the Middle East and South Asia.',
    ],
    tags: ['Bid writing', 'Leadership', 'Capacity building', 'Business planning'],
  },
  cheryl: {
    name: 'Cheryl Hooper',
    role: 'Senior Director, Fundraising & Capacity Building',
    bio: [
      "Cheryl Hooper is a multi-skilled Senior Director with 20 years' experience in fundraising, strategic planning and capacity building for UK and international NGOs, especially in Sub-Saharan Africa.",
      'A skilled grant writer with successful multi-year proposals for UKAID, USAID, Comic Relief and other strategic funders, she supports NGOs with fundraising, strategic development and mentoring across the world.',
    ],
    tags: ['Fundraising', 'Strategic planning', 'Capacity building'],
  },
  claire: {
    name: "Claire O'Donnell",
    role: 'Fundraising & Communications Specialist',
    bio: [
      "Claire O'Donnell helps small and growing NGOs tell their story, build supporter relationships and diversify their income.",
    ],
    tags: ['Proposal writing', 'Communications', 'Storytelling'],
  },
  daniel: {
    name: 'MSc. Daniel Gamboa',
    role: 'Grants & Programme Management Specialist',
    bio: [
      'Daniel Gamboa trains NGO teams in proposal development, budgeting and compliance for institutional donors.',
    ],
    tags: ['Grant management', 'Budgeting', 'Digital fundraising'],
  },
  priya: {
    name: 'Priya Nair',
    role: 'Grants Research Editor',
    bio: [
      'Priya tracks new funding calls across 40 countries and writes about practical ways small teams can compete for them.',
    ],
    tags: ['Funding research', 'Grant strategy'],
  },
};

const WT = WEBINAR_TRAINERS;

// Chhota helper: trainer ko object me bhej do, baaki cheezein category se apne aap aa jaati hain
const mkWebinar = (
  id: number,
  title: string,
  category: WebinarCategoryKey,
  date: string,
  minutes: number,
  trainer: WebinarTrainer,
  extra: Partial<Webinar> = {},
): Webinar => ({
  id,
  title,
  category,
  date,
  postedOn: date,
  minutes,
  trainer,
  ...extra,
});

// Real app me ye list API se aayegi (api.ts me getWebinars())
// Recording chahiye to videoUrl, apna summary / aim / objectives chahiye to extra me daal do
export const MOCK_WEBINARS: Webinar[] = [
  mkWebinar(
    0,
    'Structuring NGO Operations for Strategic Growth',
    'leadership',
    '2026-10-29',
    60,
    WT['chris'],
    {
      postedOn: '2026-10-14',
      lead: 'This webinar will equip NGO leaders and practitioners worldwide with practical frameworks to strengthen organisational structures, streamline operations, and improve efficiency.',
      body: 'Participants will gain actionable strategies to support strategic growth, enhance organisational effectiveness, and scale their impact sustainably. The session will also explore ways to optimise resources, strengthen internal coordination, and build resilient systems that support long-term organisational success.',
      aim: 'To equip global NGO leaders and practitioners with practical frameworks to optimise internal structures, and streamline operations, to scale impact sustainably.',
      objectives: [
        'To help NGOs build a flexible structure that easily adapts as their charities grow.',
        'To enable charities to manage funding and donor rules confidently.',
        'To guide Trustees on how to reduce paperwork to deliver projects more efficiently.',
        'To create a forum for sharing ways to track daily progress and be ready for big donors.',
      ],
      subjects: [
        'Organisational Design for Growth',
        'Strategic Flexibility & Adaptability',
        'Multi-Regional Compliance & Governance',
        'Risk Management in International Funding',
        'Streamlining Workflows & Reducing Bureaucracy',
        'Field Logistics & Agile Program Delivery',
        'Essential Data & Operational Metrics',
        'Demonstrating Institutional Readiness to Donors',
      ],
    },
  ),
  mkWebinar(
    1,
    'Everything Feels Urgent: How Small NGO Leaders Can Make Better Decisions',
    'leadership',
    '2026-10-05',
    45,
    WT['cheryl'],
  ),
  mkWebinar(
    2,
    'Donor Engagement and Relationship Building',
    'donor',
    '2026-09-03',
    60,
    WT['chris'],
  ),
  mkWebinar(
    3,
    'Sustainable Small NGO Leadership: How to Avoid Burnout and Grow Your Organisation',
    'leadership',
    '2026-08-24',
    60,
    WT['cheryl'],
  ),
  mkWebinar(
    4,
    'Beginning with the End in Mind: Designing Sustainable NGO Projects from Day One',
    'design',
    '2026-08-10',
    75,
    WT['cheryl'],
  ),
  mkWebinar(
    5,
    'Winning Donor Confidence: Building a Powerful Case for Support',
    'donor',
    '2026-07-28',
    60,
    WT['cheryl'],
  ),
  mkWebinar(
    6,
    '10 Proposal Mistakes That Cause Grant Rejections',
    'proposal',
    '2026-07-24',
    45,
    WT['claire'],
  ),
  mkWebinar(
    7,
    'Donor Engagement and Relationship Building (Repeat Session)',
    'donor',
    '2026-07-16',
    60,
    WT['chris'],
  ),
  mkWebinar(
    8,
    'Storytelling for Greater Engagement and Donations',
    'storytelling',
    '2026-07-15',
    60,
    WT['daniel'],
  ),
  mkWebinar(
    9,
    'Using Monitoring & Evaluation to Win More Grants',
    'mne',
    '2026-07-07',
    60,
    WT['chris'],
  ),
  mkWebinar(
    10,
    'Writing a Logical Framework Funders Understand',
    'design',
    '2026-10-29',
    60,
    WT['claire'],
    {
      postedOn: '2026-10-20',
    },
  ),
  mkWebinar(
    11,
    'Budgeting for Grant Proposals: Costs Donors Accept',
    'proposal',
    '2026-11-12',
    75,
    WT['daniel'],
    {
      postedOn: '2026-11-01',
    },
  ),
  mkWebinar(
    12,
    'Building a Fundraising Strategy for the Year Ahead',
    'donor',
    '2026-11-26',
    60,
    WT['cheryl'],
    {
      postedOn: '2026-11-05',
    },
  ),
  mkWebinar(
    13,
    'Measuring Impact: Indicators That Funders Trust',
    'mne',
    '2026-06-30',
    45,
    WT['claire'],
  ),
  mkWebinar(
    14,
    'Telling Your Impact Story in 500 Words',
    'storytelling',
    '2026-06-18',
    30,
    WT['daniel'],
  ),
  mkWebinar(15, 'Grant Reporting Without the Stress', 'proposal', '2026-06-09', 45, WT['priya']),
  mkWebinar(
    16,
    'Leading Remote and Hybrid NGO Teams',
    'leadership',
    '2026-05-28',
    60,
    WT['cheryl'],
  ),
  mkWebinar(
    17,
    'Learning from Failed Projects: A Practical Review',
    'mne',
    '2026-05-14',
    60,
    WT['chris'],
  ),
];

/* ----- Webinar helpers (list + details dono page use karte hain) ----- */

// Webinar kab shuru hota hai (UTC milliseconds)
export const getWebinarStart = (w: Webinar): number => {
  const [y, m, d] = w.date.split('-').map(Number);
  return Date.UTC(y, m - 1, d, WEBINAR_START_HOUR_UTC, 0, 0);
};

// upcoming = shuru nahi hua, live = chal raha hai, recorded = khatam ho chuka
export const getWebinarStatus = (w: Webinar, now: number = Date.now()): WebinarStatus => {
  const start = getWebinarStart(w);
  if (now < start) return 'upcoming';
  if (now < start + w.minutes * 60000) return 'live';
  return 'recorded';
};

// Baad me Api se aayega: this.api.getWebinar(id)
export const getWebinar = (id: number): Webinar | null =>
  MOCK_WEBINARS.find((w) => w.id === id) ?? null;

export const COURSE_PAGE_SIZES = [4, 8, 12];
export const COURSE_DEFAULT_PAGE_SIZE = 8;

// Itne minute ya usse kam = "Quick course" badge
export const COURSE_QUICK_MINUTES = 20;

// Routes (details = /course/:id)
export const COURSE_ROUTE_LIST = '/courses';
export const COURSE_ROUTE_DETAIL = '/course';

// localStorage keys (baad me API aaye to getSavedCourseIds / getCourseProgress badal dena)
export const COURSE_SAVED_KEY = 'gfu_csaved';
export const COURSE_PROGRESS_KEY = 'gfu_cprog';

export const COURSE_SORT_OPTIONS: CourseSortOption[] = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'shortest', label: 'Shortest first' },
  { key: 'longest', label: 'Longest first' },
  { key: 'az', label: 'Title A–Z' },
];

// Naya topic chahiye? Bas yahan ek object add karo (aur datatype me CourseCategoryKey me naam)
export const COURSE_CATEGORIES: CourseCategory[] = [
  {
    key: 'all',
    label: 'All courses',
    icon: 'bi-grid',
    color: '#2a5b9d',
    tint: '#e8f0fa',
    from: '#3b82c4',
    to: '#1f4f8b',
    blurb: '',
  },
  {
    key: 'ai',
    label: 'AI & technology',
    icon: 'bi-cpu',
    color: '#7c3aed',
    tint: '#efe9fb',
    from: '#8b5cc9',
    to: '#5b2f9a',
    blurb:
      'Practical ways to use AI tools in your fundraising work, with clear guidance on quality, privacy and responsible use.',
  },
  {
    key: 'strategy',
    label: 'Grant strategy',
    icon: 'bi-bullseye',
    color: '#2a5b9d',
    tint: '#e8f0fa',
    from: '#3b82c4',
    to: '#1f4f8b',
    blurb:
      'Build a clear plan for finding donors, researching grants and keeping your funding sources balanced.',
  },
  {
    key: 'partnerships',
    label: 'Partnerships',
    icon: 'bi-people',
    color: '#c2410c',
    tint: '#fdeee3',
    from: '#e08a3c',
    to: '#b4570f',
    blurb:
      'Learn how to open conversations with funders and corporate partners, and keep those relationships strong over time.',
  },
  {
    key: 'csr',
    label: 'CSR & ESG',
    icon: 'bi-flower1',
    color: '#15803d',
    tint: '#e6f4ea',
    from: '#22a37f',
    to: '#0f6f55',
    blurb:
      'Understand what CSR and ESG funders look for and how to shape your project and reporting to match.',
  },
  {
    key: 'proposal',
    label: 'Proposal writing',
    icon: 'bi-file-earmark-text',
    color: '#be185d',
    tint: '#fce7f1',
    from: '#d9669a',
    to: '#9c2f65',
    blurb:
      'Step-by-step guidance for writing clear, complete proposals that are easy for funders to review and approve.',
  },
];

// Hero ke neeche ke 3 stats. {count} = courses, {trainers} = trainers, {hours} = total hours
export const COURSE_STATS: CourseStat[] = [
  {
    icon: 'bi-grid',
    title: '{count} Courses',
    sub: 'Learn at your pace',
    color: '#2a5b9d',
    tint: '#e8f0fa',
  },
  {
    icon: 'bi-people',
    title: '{trainers} Trainers',
    sub: 'Expert-led',
    color: '#15803d',
    tint: '#e6f4ea',
  },
  {
    icon: 'bi-clock',
    title: '{hours} Hours',
    sub: 'Of learning',
    color: '#c2410c',
    tint: '#fdeee3',
  },
];

export const COURSE_PAGE_TEXT: CoursePageText = {
  title: 'Courses',
  subtitle:
    'In-depth training to boost your skills in writing proposals, finding donors, researching grants, raising funds and managing your organisation.',
  searchPlaceholder: 'Search courses, trainers...',
  searchAria: 'Search courses',
  featuredLabel: 'Quickest to finish',
  sortLabel: 'Sort by',
  showingLabel: 'Showing',
  ofLabel: 'of',
  countSingular: 'course',
  countPlural: 'courses',
  minUnit: 'min',
  minutesLabel: 'minutes',
  quickBadge: 'Quick course',
  startBtn: 'Start course',
  saveAria: 'Save course',
  emptyText: 'No courses match your filters. Try another topic, trainer or length.',
  noCourses: 'No courses found',
  loading: 'Loading courses...',
};

export const COURSE_DETAIL_TEXT: CourseDetailText = {
  backBtn: 'All courses',
  quickBadge: 'Quick course',
  metaTrainer: 'Trainer:',
  metaSelfPaced: 'Self-paced',
  lessonSingular: 'lesson',
  lessonPlural: 'lessons',
  minUnit: 'min',
  introTitle: 'Introduction',
  factVideo: 'Video time',
  factStudy: 'Study time',
  factLessons: 'Lessons',
  learnTitle: 'What you will learn',
  learnLead: 'The course outlines the following aspects',
  lessonsTitle: 'Course lessons',
  lessonsHint: 'Tap a lesson to mark it complete. Your progress is saved on this device.',
  ctaTitle: 'Ready to begin?',
  ctaSub: '{min} minutes, self-paced. Pause and come back any time.',
  trainerTitle: 'Your trainer',
  trainerRole: 'The Trainer',
  trainerSoon: 'Trainer profile will be added soon.',
  progressTitle: 'Your progress',
  progressText: '{n} of {total} {unit} complete',
  btnStart: 'Start course',
  btnContinue: 'Continue course',
  btnReview: 'Review course',
  favBtn: 'Save for later',
  favBtnOn: 'Saved to favorites',
  copyBtn: 'Copy link',
  tocTitle: 'On this page',
  moreTitle: 'More courses',
  navAria: 'More courses',
  prev: 'Previous course',
  next: 'Next course',
  atFirst: 'This is the first course',
  atLast: 'This is the last course',
  toastStarted: 'Course started. Mark each lesson complete as you go.',
  toastDone: 'Course complete. Well done!',
  toastSaved: 'Course saved',
  toastUnsaved: 'Removed from saved',
  linkCopied: 'Link copied',
  copyFailed: 'Could not copy the link',
  loading: 'Loading course...',
  notFoundTitle: 'Course not found',
  notFoundText: 'This course may have been moved or removed.',
};

// Har category ke default "What you will learn" points (course ka apna outcomes na ho to)
export const COURSE_CATEGORY_OUTCOMES: Record<CourseCategoryKey, string[]> = {
  ai: [
    'Use AI tools in your fundraising work with confidence.',
    'Protect beneficiary and donor information when using digital tools.',
  ],
  strategy: [
    'Plan where to look for donors and grants.',
    'Balance your funding sources so no single funder carries the organisation.',
  ],
  partnerships: [
    'Open conversations with funders and corporate partners.',
    'Keep partnerships strong with clear communication over time.',
  ],
  csr: [
    'Understand what CSR and ESG funders look for.',
    'Shape your project and reporting to match their priorities.',
  ],
  proposal: [
    'Structure each section so reviewers can score it easily.',
    'Check your draft against a simple pre-submission list.',
  ],
};

// Real app me trainers API se aayenge. photo me real image ka url daalo
export const COURSE_TRAINERS: Record<string, CourseTrainer> = {
  gopal: {
    name: 'Gopal Kumar Jain',
    role: 'The Trainer',
    bio: [
      'Gopal Kumar Jain is a senior developmental sector professional with over 25 years of rich experience in the areas of NGO Management, Fundraising, Corporate Partnerships, CSR Management, Branding and Communications, Programme Management and Compliance Management.',
      'Voiceovers to his videos are provided by Vidushi Jain.',
    ],
    tags: ['NGO Management', 'Fundraising', 'CSR Management', 'Compliance'],
    color: '#2a5b9d',
  },
  noriko: {
    name: 'Noriko Nayuki (Noguchi)',
    role: 'The Trainer',
    bio: [], // profile aane par yahan paragraphs daal do
    tags: [],
    color: '#be185d',
  },
};

const CTR = COURSE_TRAINERS;

// Chhota helper: category aur trainer do, baaki cheezein apne aap aa jaati hain
const mkCourse = (
  id: number,
  title: string,
  category: CourseCategoryKey,
  trainer: CourseTrainer,
  minutes: number,
  extra: Partial<Course> = {},
): Course => ({ id, title, category, trainer, minutes, ...extra });

// Real app me ye list API se aayegi (api.ts me getCourses())
// Apna summary / outcomes / lessons chahiye to extra me daal do
export const MOCK_COURSES: Course[] = [
  mkCourse(
    1,
    'Using Generative AI to Personalize Grant Applications for Global Foundation Requirements',
    'ai',
    CTR['gopal'],
    60,
    {
      summary:
        'Discover how generative AI can help your NGO tailor grant applications to the requirements of global foundations, with practical ways to personalise each proposal.',
    },
  ),
  mkCourse(
    2,
    'Zero Project History? Strategic Grant-Winning Secrets for Newly Registered Global Nonprofits',
    'strategy',
    CTR['gopal'],
    14,
    {
      summary:
        'Learn how a newly registered NGO can build donor trust, show impact without a track record and compete for grants of every size.',
    },
  ),
  mkCourse(
    3,
    'AI Data Privacy for NGOs: Safeguarding Vulnerable Beneficiary Information in Digital Proposals',
    'ai',
    CTR['gopal'],
    15,
    {
      summary:
        'See how to use AI responsibly in fundraising and proposal writing, including data protection and keeping beneficiary information safe.',
    },
  ),
  mkCourse(
    4,
    'AI Forecasting: Predicting Global Funding Shifts to Adjust Your NGO Sustainability Plan',
    'ai',
    CTR['gopal'],
    13,
    {
      summary:
        'The funding landscape is shifting worldwide. Learn to read the trends and adjust your sustainability plan before they affect you.',
    },
  ),
  mkCourse(5, 'Building Corporate Partnerships for NGOs', 'partnerships', CTR['gopal'], 60, {
    summary:
      'Gain the skills to build and sustain partnerships with more than 100 corporate organisations that fund and support NGOs.',
  }),
  mkCourse(6, 'How to Write an Effective CSR Proposal', 'csr', CTR['gopal'], 60, {
    summary:
      'A complete guide to crafting impactful project proposals tailored to the needs of Corporate Social Responsibility funders.',
  }),
  mkCourse(
    7,
    'CSR, ESG and Sustainability: Commonalities and Differences. How to Raise Funds in the Changing Face of the Business World',
    'csr',
    CTR['gopal'],
    60,
    {
      summary:
        'Understand how CSR, ESG and sustainability overlap and differ, and how to raise funds as the business world changes.',
    },
  ),
  mkCourse(
    8,
    'Why Was Our Application Turned Down? Possible Reasons and How to Prevent It from Happening Again (Part 2)',
    'proposal',
    CTR['noriko'],
    90,
    {
      summary:
        'Explore the common reasons applications are turned down and how to prevent them next time, for individuals and organisations.',
    },
  ),
  mkCourse(9, 'Prompting AI Tools to Research Donors Faster', 'ai', CTR['gopal'], 30),
  mkCourse(10, 'Using AI to Draft and Edit Grant Narratives', 'ai', CTR['gopal'], 45),
  mkCourse(11, 'Automating Grant Deadline Tracking with Free Tools', 'ai', CTR['gopal'], 20),
  mkCourse(12, 'Ethical AI Use in NGO Communications', 'ai', CTR['noriko'], 25),
  mkCourse(13, 'Building a Diversified Funding Strategy', 'strategy', CTR['gopal'], 60),
  mkCourse(14, 'How to Research Grants Like a Professional', 'strategy', CTR['gopal'], 45),
  mkCourse(15, 'Finding the Right Donor for Your Programme', 'strategy', CTR['gopal'], 60),
  mkCourse(16, 'Planning Your Fundraising Calendar for the Year', 'strategy', CTR['noriko'], 30),
  mkCourse(
    17,
    'Funding Sustainability: Reducing Dependence on One Donor',
    'strategy',
    CTR['gopal'],
    75,
  ),
  mkCourse(18, 'Crowdfunding Basics for Small NGOs', 'strategy', CTR['noriko'], 40),
  mkCourse(
    19,
    'Approaching Corporate Donors: A First-Meeting Guide',
    'partnerships',
    CTR['gopal'],
    45,
  ),
  mkCourse(20, 'Managing Long-Term Donor Relationships', 'partnerships', CTR['noriko'], 60),
  mkCourse(21, 'Foundation Funding 101: How Foundations Decide', 'partnerships', CTR['gopal'], 50),
  mkCourse(22, 'Building Alliances with Local Government', 'partnerships', CTR['noriko'], 35),
  mkCourse(23, 'Aligning Your Project with CSR Priorities', 'csr', CTR['gopal'], 45),
  mkCourse(24, 'Measuring and Reporting CSR Impact', 'csr', CTR['gopal'], 60),
  mkCourse(25, 'ESG Reporting Basics for Nonprofits', 'csr', CTR['noriko'], 40),
  mkCourse(26, 'Employee Volunteering Programmes as a Funding Bridge', 'csr', CTR['gopal'], 25),
  mkCourse(27, 'Writing a Strong Problem Statement', 'proposal', CTR['noriko'], 40),
  mkCourse(28, 'Budgets That Funders Trust: A Step-by-Step Guide', 'proposal', CTR['gopal'], 75),
  mkCourse(29, 'Logical Frameworks Made Simple', 'proposal', CTR['gopal'], 60),
  mkCourse(30, 'Editing Your Proposal Before You Submit', 'proposal', CTR['noriko'], 30),
  mkCourse(31, 'Responding to Funder Feedback and Reapplying', 'proposal', CTR['noriko'], 45),
  mkCourse(32, 'Writing an Executive Summary That Gets Read', 'proposal', CTR['gopal'], 20),
];

/* ----- Course helpers (list + details dono page use karte hain) ----- */

// Baad me Api se aayega: this.api.getCourse(id)
export const getCourse = (id: number): Course | null =>
  MOCK_COURSES.find((c) => c.id === id) ?? null;

// Lessons nahi diye to ek "SlideShow" lesson ban jaata hai
export const getCourseLessons = (c: Course): CourseLesson[] =>
  c.lessons?.length
    ? c.lessons
    : [{ title: `${c.title} - SlideShow`, format: 'PDF slides', minutes: c.minutes }];

// "What you will learn": apna outcomes, nahi to summary + category ke default points
export const getCourseOutcomes = (c: Course): string[] => {
  if (c.outcomes?.length) return c.outcomes;
  const blurb = COURSE_CATEGORIES.find((x) => x.key === c.category)?.blurb ?? '';
  return [c.summary || blurb, ...COURSE_CATEGORY_OUTCOMES[c.category]];
};

// "Noriko Nayuki (Noguchi)" => "NN"
export const getInitials = (name: string): string => {
  const parts = name
    .replace(/\(.*\)/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};

/* ----- Saved courses + progress (abhi localStorage, baad me API) ----- */
const csRead = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const csWrite = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage band hai to chup-chaap chhod do */
  }
};

export const getSavedCourseIds = (): number[] => csRead<number[]>(COURSE_SAVED_KEY, []);

export const setSavedCourseIds = (ids: number[]): void => csWrite(COURSE_SAVED_KEY, ids);

export const getCourseProgress = (id: number | string): CourseProgress =>
  csRead<Record<string, CourseProgress>>(COURSE_PROGRESS_KEY, {})[id] ?? {
    started: false,
    done: [],
  };

export const setCourseProgress = (id: number | string, p: CourseProgress): void => {
  const all = csRead<Record<string, CourseProgress>>(COURSE_PROGRESS_KEY, {});
  all[id] = p;
  csWrite(COURSE_PROGRESS_KEY, all);
};
// Page 1 (bina search) pe grid me kitne card (3 featured + 6 grid = 9 = 8 + 1)
// export const WEBINAR_FIRST_PAGE_GRID = 6;

/* =====================================================
   35. PDF VIEWER + SAMPLE PROPOSAL / EBOOK DETAILS
   ===================================================== */

// pdfUrl na ho to ye demo PDF khulegi. Real PDF aane par bas pdfUrl daalo.
export const DEMO_PDF_URL =
  'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf';

// pdf.worker ka path (angular.json ke assets glob se milta hai)
export const PDF_WORKER_SRC = '/pdfjs/pdf.worker.min.mjs';

export const PDF_ZOOM_STEP = 0.25;
export const PDF_ZOOM_MIN = 0.5;
export const PDF_ZOOM_MAX = 3;
export const PDF_PAGE_GAP_PAD = 32; // fit-width me left-right padding (px)
export const PDF_ZOOM_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
export const PDF_THUMB_WIDTH = 120; // sidebar thumbnail ki width (px)

export const PDF_VIEWER_TEXT: PdfViewerText = {
  pageLabel: 'Page',
  first: 'First page',
  last: 'Last page',
  prev: 'Previous page',
  next: 'Next page',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomLabel: 'Zoom level',
  fitWidth: 'Fit to width',
  fitPage: 'Fit to page',
  rotateCw: 'Rotate clockwise',
  rotateCcw: 'Rotate counterclockwise',
  sidebar: 'Toggle page thumbnails',
  tools: 'Tools',
  fullscreen: 'Presentation mode',
  exitFullscreen: 'Exit presentation mode',
  print: 'Print',
  preparingPrint: 'Preparing document for print...',
  download: 'Download PDF',
  handTool: 'Hand tool',
  loading: 'Loading document...',
  errorTitle: 'Could not load this PDF',
  errorText: 'Check your connection or try again in a moment.',
  retry: 'Try again',
};

export const SP_ROUTE_LIST = '/sample-proposals';
export const EB_ROUTE_LIST = '/ebooks';

export const SP_DETAIL_TEXT: ResourceDetailText = {
  backBtn: 'All sample proposals',
  eyebrow: 'SAMPLE PROPOSAL',
  readBtn: 'Read online',
  downloadBtn: 'Download PDF',
  addToList: 'Add to Download List',
  inList: 'In Download List',
  favBtn: 'Save to favorites',
  favBtnOn: 'Saved to favorites',
  copyBtn: 'Copy link',
  linkCopied: 'Link copied',
  copyFailed: 'Could not copy the link',
  aboutTitle: 'About this proposal',
  defaultAbout:
    'A complete sample grant proposal you can read online. Use its structure, wording and budget layout as a guide for your own application.',
  topicsTitle: 'What is inside',
  previewTitle: 'Read the proposal',
  previewSub: 'Scroll to read, or use the toolbar to zoom, jump to a page or go full screen.',
  factFile: 'File',
  factPages: 'Pages',
  factUpdated: 'Updated',
  factArea: 'Area of interest',
  notFoundTitle: 'Sample proposal not found',
  notFoundText: 'This proposal may have been moved or removed.',
  notFoundBtn: 'Back to sample proposals',
};

export const EB_DETAIL_TEXT: ResourceDetailText = {
  backBtn: 'All ebooks',
  eyebrow: 'EBOOK',
  readBtn: 'Read online',
  downloadBtn: 'Download PDF',
  addToList: '',
  inList: '',
  favBtn: 'Save to favorites',
  favBtnOn: 'Saved to favorites',
  copyBtn: 'Copy link',
  linkCopied: 'Link copied',
  copyFailed: 'Could not copy the link',
  aboutTitle: 'About this ebook',
  defaultAbout:
    'A free guide to help you raise funds and run stronger programs. Read it online or download the PDF to keep.',
  topicsTitle: 'What you will learn',
  previewTitle: 'Read the ebook',
  previewSub: 'Scroll to read, or use the toolbar to zoom, jump to a page or go full screen.',
  factFile: 'File',
  factPages: 'Pages',
  factUpdated: 'Updated',
  factArea: 'Area of interest',
  notFoundTitle: 'Ebook not found',
  notFoundText: 'This ebook may have been moved or removed.',
  notFoundBtn: 'Back to ebooks',
};

// Baad me Api se aayega: this.api.getSampleProposal(id) / getEbook(id)
export const getSampleProposal = (id: string | null): SampleProposal | null =>
  MOCK_SAMPLE_PROPOSALS.find((p) => String(p.id) === id) ?? null;

export const getEbook = (id: string | null): Ebook | null =>
  MOCK_EBOOKS.find((b) => String(b.id) === id) ?? null;

export const SP_REQUEST_TEXT: DownloadRequestText = {
  requestBtn: 'Request to Download',
  inList: 'View Download List',
  viewList: 'View Download List',
  limitReached: 'Download limit reached for this plan period.',
  added: 'Added to your Download List',
  usedLabel: 'downloads used',
  leftLabel: 'left',
  note: 'Sample proposals can only be downloaded through your Download List, within your plan limit.',
  noteFull: 'You have used all your downloads. New downloads open in your next plan period.',
};

/* =====================================================
   36. PUBLIC HOME PAGE (login ke bahar) ka data
   ===================================================== */
export const PUBLIC_NAV: PublicNavLink[] = [
  { label: 'Home', path: '/' },
  { label: 'Premium Features', path: '/premium-features' },
  { label: 'Pricing', path: '/pricing' },
];

export const PUBLIC_SIGNIN_LABEL = 'Sign in';
export const PUBLIC_DASHBOARD_LABEL = 'Dashboard'; // login hone par button ye dikhayega

export const HOME_HERO: HomeHero = {
  eyebrow: 'Your next opportunity starts here',
  titleStart: 'Find the funding to',
  titleAccent: 'move your mission forward.',
  text: 'Discover US grants, connect with funding opportunities and build stronger applications — all in one dedicated workspace.',
  primaryBtn: 'Become a member',
  primaryLink: '/pricing',
  secondaryBtn: 'Explore premium features',
  secondaryLink: '/premium-features',
  audience: 'For nonprofits · Businesses · Individuals',
};

export const HOME_HERO_PANEL: HomeHeroPanel = {
  head: 'Your funding journey',
  heading: 'What would you like to fund?',
  search: 'Community development projects',
  tiles: [
    { icon: 'bi-search', label: 'Discover grants' },
    { icon: 'bi-calendar3', label: 'Plan deadlines' },
    { icon: 'bi-star', label: 'Save opportunities' },
  ],
  line: 'Explore funding by your interests',
  floatTop: 'AI-assisted discovery',
  floatBottom: 'Your research, organized',
  caption: 'Illustrative product experience',
};

export const HOME_JOURNEY: HomeJourneyStep[] = [
  { no: '01', title: 'Discover', sub: 'Find relevant funding' },
  { no: '02', title: 'Plan', sub: 'Track deadlines and alerts' },
  { no: '03', title: 'Prepare', sub: 'Learn and build applications' },
];

export const HOME_FEATURES_HEAD: HomeSectionHead = {
  eyebrow: 'Built for your funding journey',
  title: 'Everything you need to take the next step',
  text: 'Explore the tools that help you discover, plan and prepare.',
};

export const HOME_FEATURES_BTN = {
  label: 'Explore all premium features',
  link: '/premium-features',
};

// Home par sirf ye 6 dikhte hain. (Premium Features page me baaki bhi add kar sakte ho)
export const HOME_FEATURES: HomeFeature[] = [
  {
    key: 'ai',
    category: 'Discover',
    icon: 'bi-stars',
    title: 'AI-powered grant discovery',
    text: 'Describe your initiative, the community you serve and the kind of support you need. AI-assisted discovery helps you explore opportunities without starting with a complicated set of keywords.',
    points: [
      'Describe your project',
      'Explore relevant opportunities',
      'Refine your funding search',
    ],
    benefit: 'Spend less time figuring out what to search for.',
    art: 0,
  },
  {
    key: 'search',
    category: 'Discover',
    icon: 'bi-search',
    title: 'Advanced grant search',
    text: 'Narrow your research using location, thematic area, dates and opportunity type. Instead of reviewing every listing, build a focused search around the needs of your organization.',
    points: ['State and topic filters', 'Opportunity types', 'Date-based discovery'],
    benefit: 'Focus on grants that fit your mission.',
    art: 1,
  },
  {
    key: 'map',
    category: 'Discover',
    icon: 'bi-geo-alt',
    title: 'Interactive grants map',
    text: 'Explore opportunities geographically and understand where funding is available. Use the map as a starting point for research in the states where your programs operate.',
    points: ['Explore US states', 'Regional discovery', 'Location-based research'],
    benefit: 'Identify funding in the places you serve.',
    art: 2,
  },
  {
    key: 'calendar',
    category: 'Plan',
    icon: 'bi-calendar3',
    title: 'Deadline calendar',
    text: 'Organize your funding research around upcoming closing dates. Switch between calendar, list and grid views to identify priorities and allocate preparation time.',
    points: ['Calendar view', 'List and grid views', 'Upcoming deadlines'],
    benefit: 'Plan applications around important dates.',
    art: 0,
  },
  {
    key: 'alerts',
    category: 'Plan',
    icon: 'bi-bell',
    title: 'Personalized funding alerts',
    text: 'Choose up to 10 states and 10 thematic areas to tailor your daily email digest. Stay informed about opportunities relevant to your interests without repeating the same search every day.',
    points: ['Up to 10 states', 'Up to 10 thematic areas', 'Daily email digest'],
    benefit: 'Keep relevant opportunities on your radar.',
    art: 1,
  },
  {
    key: 'proposals',
    category: 'Learn',
    icon: 'bi-journal-text',
    title: 'Sample proposals',
    text: 'Explore proposal examples by topic to understand how funding requests can be structured. Use the examples as learning references while developing an application specific to your project.',
    points: ['Topic-based examples', 'PDF download list', 'Proposal structure'],
    benefit: 'Learn how to structure your next application.',
    art: 3,
  },
];

export const HOME_WHY: HomeWhy = {
  eyebrow: 'Why GrantsforUS',
  title: 'Spend more time on your mission, less time searching.',
  paragraphs: [
    'Funding research can involve reviewing multiple sources, tracking deadlines and gathering application resources. GrantsforUS brings these activities together so you can move from discovery to preparation with a clearer plan.',
    'Explore opportunities by location and focus area, keep useful research organized, and develop your skills with practical learning resources.',
  ],
  btn: 'Discover the toolkit',
  link: '/premium-features',
  points: [
    {
      title: '01 / Discover with purpose',
      text: 'Focus your research on opportunities aligned with your project.',
    },
    {
      title: '02 / Stay prepared',
      text: 'Use deadline views and personalized alerts to plan ahead.',
    },
    {
      title: '03 / Build confidence',
      text: 'Learn from proposal examples, videos and educational resources.',
    },
  ],
};

export const HOME_AUDIENCE_HEAD: HomeSectionHead = {
  eyebrow: 'Who it is for',
  title: 'Funding research for different ambitions',
  text: 'Explore opportunities that suit your goals. Always check the eligibility criteria of each grant.',
};

export const HOME_AUDIENCE: HomeAudience[] = [
  {
    label: '01 / Nonprofits',
    title: 'Strengthen your community impact',
    text: 'Research funding for programs, services and community initiatives, and prepare for upcoming application deadlines.',
  },
  {
    label: '02 / Businesses',
    title: 'Explore opportunities for growth',
    text: 'Identify relevant funding opportunities for your business goals and review eligibility before applying.',
  },
  {
    label: '03 / Individuals',
    title: 'Move your ideas forward',
    text: 'Explore grants related to your interests and use learning resources to understand the application process.',
  },
];

export const HOME_STEPS_HEAD: HomeSectionHead = {
  eyebrow: 'How it works',
  title: 'From your first search to your next application',
};

export const HOME_STEPS: HomeStep[] = [
  {
    no: '01',
    title: 'Define your goals',
    text: 'Identify the project, location and funding interests that matter to you.',
  },
  {
    no: '02',
    title: 'Discover opportunities',
    text: 'Explore AI-assisted discovery, search filters and the grants map.',
  },
  {
    no: '03',
    title: 'Organize your research',
    text: 'Save useful opportunities and review deadlines and alerts.',
  },
  {
    no: '04',
    title: 'Prepare your application',
    text: 'Explore sample proposals and learning resources before applying.',
  },
];

export const HOME_MEMBERSHIP: HomeMembership = {
  eyebrow: 'Membership',
  title: 'Start exploring. Unlock more when you are ready.',
  text: 'Browse grants with the free plan or explore membership for advanced discovery, customized alerts and additional resources.',
  btn: 'Compare plans',
  link: '/pricing',
  planName: 'Member',
  price: '$9.99',
  per: '/ month',
  planText: 'Advanced search, personalized alerts and an ad-free experience.',
  planBtn: 'See membership details',
};

export const HOME_FAQ_TITLE = 'Frequently asked questions';

export const HOME_FAQ: HomeFaq[] = [
  {
    q: 'What is GrantsforUS?',
    a: 'A platform for discovering US funding opportunities and accessing grant research and learning tools.',
  },
  {
    q: 'Can I explore grants for free?',
    a: 'Yes. The free plan includes grant viewing and random grant alerts.',
  },
  {
    q: 'Does membership guarantee funding?',
    a: 'No. Funding decisions are made by the relevant funders. Review eligibility and application requirements before applying.',
  },
  {
    q: 'How do personalized alerts work?',
    a: 'Members can select up to 10 states and 10 thematic areas for a daily email digest.',
  },
];

export const HOME_CTA: HomeCta = {
  title: 'Make your next funding search count.',
  text: 'Choose the membership that works for you.',
  btn: 'View membership plans',
  link: '/pricing',
};

export const PUBLIC_FOOTER: PublicFooterInfo = {
  brand: 'GrantsforUS',
  about: 'Grow with Grants. Discover funding opportunities across the United States.',
  copyright:
    'All rights reserved © FUNDSFORNGOS, LLC. Information is provided for informational purposes without warranty.',
  quickTitle: 'Quick links',
  quickLinks: [
    { label: 'Home', path: '/' },
    { label: 'Pricing', path: '/pricing' },
    { label: 'Features', path: '/premium-features' },
  ],
  contactTitle: 'Contact us',
  addressLines: [
    'FUNDSFORNGOS, LLC',
    '140 Broadway, 46th Floor',
    'New York, NY 10005',
    'United States',
  ],
  supportLabel: 'Support',
  bottom: '© GrantsforUS · FUNDSFORNGOS, LLC',
  helpLabel: 'Help',
  supportTitle: 'Support',
  supportText: 'Have a question about GrantsforUS? Reach out to us and we will get back to you.',
  supportEmail: 'support@fundsforngos.com',
  supportPhone: '+1 855 866 2396',
  closeBtn: 'Close',
};
/* =====================================================
   37. PREMIUM FEATURES page ka data
   ===================================================== */
export const PREMIUM_HERO: PremiumHero = {
  eyebrow: 'The premium experience',
  titleStart: 'More than a grant database.',
  titleAccent: 'Your funding toolkit.',
  text: 'Discover powerful search tools, personalized alerts, learning resources and a workspace built around your funding journey.',
  btn: 'Explore membership',
  link: '/pricing',
};

export const PREMIUM_PAGE_TEXT: PremiumPageText = {
  title: 'Explore premium features',
  countText: '{count} tools to support your journey',
};

// Naya tab chahiye? Yahan ek line add karo (aur HomeFeature.category type me naam)
export const PREMIUM_TABS: PremiumTab[] = [
  { key: 'All', label: 'All' },
  { key: 'Discover', label: 'Discover' },
  { key: 'Plan', label: 'Plan' },
  { key: 'Learn', label: 'Learn' },
  { key: 'Organize', label: 'Organize' },
];

export const PREMIUM_FEATURES: HomeFeature[] = [
  {
    key: 'ai',
    category: 'Discover',
    icon: 'bi-stars',
    title: 'AI-powered grant discovery',
    text: 'Describe your initiative, the community you serve and the kind of support you need. AI-assisted discovery helps you explore opportunities without starting with a complicated set of keywords.',
    points: [
      'Describe your project',
      'Explore relevant opportunities',
      'Refine your funding search',
    ],
    benefit: 'Spend less time figuring out what to search for.',
    art: 0,
  },
  {
    key: 'search',
    category: 'Discover',
    icon: 'bi-search',
    title: 'Advanced grant search',
    text: 'Narrow your research using location, thematic area, dates and opportunity type. Instead of reviewing every listing, build a focused search around the needs of your organization.',
    points: ['State and topic filters', 'Opportunity types', 'Date-based discovery'],
    benefit: 'Focus on grants that fit your mission.',
    art: 1,
  },
  {
    key: 'map',
    category: 'Discover',
    icon: 'bi-geo-alt',
    title: 'Interactive grants map',
    text: 'Explore opportunities geographically and understand where funding is available. Use the map as a starting point for research in the states where your programs operate.',
    points: ['Explore US states', 'Regional discovery', 'Location-based research'],
    benefit: 'Identify funding in the places you serve.',
    art: 2,
  },
  {
    key: 'latest',
    category: 'Discover',
    icon: 'bi-arrow-up-right-circle',
    title: 'Latest grants',
    text: 'Keep up with newly published funding opportunities. Review funding ranges, donors and deadlines together, then investigate the opportunities that align with your work.',
    points: ['New opportunities', 'Funding ranges', 'Donor and deadline details'],
    benefit: 'Review key details without leaving the listing.',
    art: 3,
  },
  {
    key: 'calendar',
    category: 'Plan',
    icon: 'bi-calendar3',
    title: 'Deadline calendar',
    text: 'Organize your funding research around upcoming closing dates. Switch between calendar, list and grid views to identify priorities and allocate preparation time.',
    points: ['Calendar view', 'List and grid views', 'Upcoming deadlines'],
    benefit: 'Plan applications around important dates.',
    art: 0,
  },
  {
    key: 'alerts',
    category: 'Plan',
    icon: 'bi-bell',
    title: 'Personalized funding alerts',
    text: 'Choose up to 10 states and 10 thematic areas to tailor your daily email digest. Stay informed about opportunities relevant to your interests without repeating the same search every day.',
    points: ['Up to 10 states', 'Up to 10 thematic areas', 'Daily email digest'],
    benefit: 'Keep relevant opportunities on your radar.',
    art: 1,
  },
  {
    key: 'donors',
    category: 'Discover',
    icon: 'bi-bank',
    title: 'Donor search',
    text: 'Research potential funders by country and focus area. Save useful donor profiles and build a reference list for future funding research and outreach planning.',
    points: ['Country filters', 'Areas of interest', 'Saved donor profiles'],
    benefit: 'Build a focused list of potential funders.',
    art: 2,
  },
  {
    key: 'proposals',
    category: 'Learn',
    icon: 'bi-journal-text',
    title: 'Sample proposals',
    text: 'Explore proposal examples by topic to understand how funding requests can be structured. Use the examples as learning references while developing an application specific to your project.',
    points: ['Topic-based examples', 'PDF download list', 'Proposal structure'],
    benefit: 'Learn how to structure your next application.',
    art: 3,
  },
  {
    key: 'videos',
    category: 'Learn',
    icon: 'bi-play-circle',
    title: 'Training videos',
    text: 'Build practical knowledge through recorded training on fundraising, proposal writing and NGO management. Revisit relevant topics as you prepare your next funding application.',
    points: ['Fundraising', 'Proposal writing', 'NGO management'],
    benefit: 'Build practical skills at your own pace.',
    art: 0,
  },
  {
    key: 'webinars',
    category: 'Learn',
    icon: 'bi-camera-video',
    title: 'Webinars',
    text: 'Explore live and recorded expert-led sessions covering fundraising and related topics. Learn new approaches and apply relevant ideas to your own funding strategy.',
    points: ['Live sessions', 'Recorded webinars', 'Practical learning'],
    benefit: 'Learn practical approaches to fundraising.',
    art: 1,
  },
  {
    key: 'library',
    category: 'Learn',
    icon: 'bi-book',
    title: 'Articles, eBooks & courses',
    text: 'Explore a library of guides, insights and educational resources. Develop a stronger understanding of funding research and application preparation at your own pace.',
    points: ['Articles and guides', 'eBooks', 'Courses'],
    benefit: 'Strengthen your funding knowledge.',
    art: 2,
  },
  {
    key: 'workspace',
    category: 'Organize',
    icon: 'bi-star',
    title: 'Personal workspace',
    text: 'Keep important research in one organized place. Return to favorite grants, saved searches, archived opportunities and downloads as your funding priorities evolve.',
    points: ['Favorites and saved searches', 'Archived grants', 'Downloads'],
    benefit: 'Return to important opportunities when you need them.',
    art: 3,
  },
];

/* =====================================================
   38. PRICING page ka data
   ===================================================== */
export const PRICING_HEAD: PricingHead = {
  crumbHome: 'Home',
  crumbCurrent: 'Pricing',
  eyebrow: 'Membership plans',
  title: 'Choose the right plan for you',
  text: 'Start exploring for free, or unlock the complete funding toolkit with membership.',
};

// Button ka link: abhi login page. Signup / checkout ka route ban jaye to yahan badal dena
export const PRICING_PLANS: PricingPlan[] = [
  {
    key: 'free',
    name: 'Free',
    tagline: 'Start exploring grant opportunities.',
    price: '$0',
    per: '/ month',
    features: ['Supported by ads', 'View grants', 'Random grant alerts'],
    btn: 'Select Free',
    link: '/login',
  },
  {
    key: 'member',
    name: 'Member',
    tagline: 'Find relevant grants with advanced tools.',
    price: '$9.99',
    per: '/ month',
    features: [
      'A clean & ad-free experience',
      'View grants',
      'Customized grant alerts',
      'Search grants',
      'Customer support',
      'AI-powered grant discovery',
      'Advanced search and grants map',
      'Deadline calendar and personalized alerts',
      'Donor search and learning resources',
      'Personal workspace and saved opportunities',
    ],
    btn: 'Become a member',
    link: '/login',
    popular: true,
    ribbon: 'Popular',
  },
];

export const PRICING_COMPARE: PricingCompareText = {
  title: 'Compare plan features',
  colFeature: 'Features',
  colFree: 'Free',
  colMember: 'Member',
};

// true = tick, false = dash, string = text. "Not specified" ki jagah false likhoge to dash dikhega
const NS = 'Not specified';

export const PRICING_ROWS: PricingRow[] = [
  { feature: 'View grants', free: true, member: true },
  { feature: 'Grant alerts', free: 'Random', member: 'Customized' },
  { feature: 'Ad-free experience', free: false, member: true },
  { feature: 'Search grants', free: false, member: true },
  { feature: 'Customer support', free: false, member: true },
  { feature: 'AI-powered grant discovery', free: NS, member: true },
  { feature: 'Advanced grant search', free: NS, member: true },
  { feature: 'Interactive grants map', free: NS, member: true },
  { feature: 'Latest grants', free: NS, member: true },
  { feature: 'Deadline calendar', free: NS, member: true },
  { feature: 'Personalized funding alerts', free: NS, member: true },
  { feature: 'Donor search', free: NS, member: true },
  { feature: 'Sample proposals', free: NS, member: true },
  { feature: 'Training videos', free: NS, member: true },
  { feature: 'Webinars', free: NS, member: true },
  { feature: 'Articles, eBooks & courses', free: NS, member: true },
  { feature: 'Personal workspace', free: NS, member: true },
];

// Limits upar (section 23) ke constants se hi aati hain
export const PRICING_NOTE = `Sample proposal downloads: ${DOWNLOAD_MONTHLY_LIMIT} per month on monthly plans or ${DOWNLOAD_LIMIT} per year on annual plans.`;

/* =====================================================
   FUNDING INSIGHTS page ka data
   Yahan sirf labels / settings hain. Saare numbers API se aate hain.
   ===================================================== */
export const FI_TABS: InsightTab[] = [
  { key: 'overview', label: 'Overview', icon: 'bi-bar-chart' },
  { key: 'trends', label: 'Trends', icon: 'bi-graph-up-arrow' },
  { key: 'state', label: 'By State', icon: 'bi-geo-alt' },
  { key: 'sector', label: 'By Sector', icon: 'bi-layers' },
  { key: 'donor', label: 'Donor Insights', icon: 'bi-people' },
  { key: 'reports', label: 'Download Reports', icon: 'bi-download' },
];

export const FI_PERIODS: InsightPeriod[] = [
  { months: 3, label: 'Last 3 Months' },
  { months: 6, label: 'Last 6 Months' },
  { months: 12, label: 'Last 12 Months' },
];

export const FI_SECTORS: InsightSector[] = [
  { name: 'Education', label: 'Education', color: '#4f8ef7' },
  { name: 'Community Development', label: 'Community Development', color: '#34c27b' },
  { name: 'Health', label: 'Healthcare', color: '#9b6bdf' },
  { name: 'Environment', label: 'Environment', color: '#f9ab3c' },
  { name: 'Business & Industry', label: 'Business & Industry', color: '#f76fa3' },
  { name: 'Arts & Culture', label: 'Arts & Culture', color: '#79bdf8' },
];

export const FI_REPORTS: InsightReport[] = [
  {
    key: 'summary',
    title: 'Summary Report',
    text: 'Key numbers and how they changed from the previous period.',
    icon: 'bi-clipboard-data',
  },
  {
    key: 'trend',
    title: 'Monthly Trend Report',
    text: 'Grants published in each month with estimated funding.',
    icon: 'bi-graph-up-arrow',
  },
  {
    key: 'state',
    title: 'State Report',
    text: 'Grant opportunities in every state, ranked from high to low.',
    icon: 'bi-geo-alt',
  },
  {
    key: 'sector',
    title: 'Sector Report',
    text: 'Grants in each sector with their share.',
    icon: 'bi-pie-chart',
  },
];
