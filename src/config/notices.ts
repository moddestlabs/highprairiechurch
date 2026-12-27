export interface NoticeDetailItem {
  label: string;
  date: string;
  time: string;
  location: string;
  address?: string;
  note?: string;
}

export interface InlineNoticeConfig {
  id: string;
  enabled: boolean;
  // Optional inclusive YYYY-MM-DD local date window for automatic display
  startDate?: string;
  endDate?: string;
  colors: {
    accent: string;
    background: string;
    border: string;
    textDark: string;
  };
  tagline: string;
  heading: string;
  image?: string;
  imageAlt?: string;
  scripture?: string;
  scriptureRef?: string;
  description: string;
  details?: NoticeDetailItem[];
  buttonText: string;
  buttonUrl: string;
}

export const INLINE_NOTICES: InlineNoticeConfig[] = [
  {
    id: 'susan-stafford-memorial',
    enabled: true,
    // Automatically displays through the day after the Jan 2, 2027 memorial service.
    // The permanent memorial page at /memorial/susan-stafford/ remains live indefinitely.
    startDate: '2026-12-26',
    endDate: '2027-01-03',
    colors: {
      accent: '#2c3e50',      // Dignified slate navy
      background: '#f8f7f4',  // Warm ivory parchment
      border: '#d6d2c4',      // Soft stone border
      textDark: '#1f2937',    // Deep charcoal
    },
    tagline: 'In Loving Memory',
    heading: 'Susan Stafford',
    image: '/images/susan-stafford.jpg',
    imageAlt: 'Childhood portrait of Susan Stafford',
    scripture: 'Well done, good and faithful servant. Enter into the joy of your master.',
    scriptureRef: 'Matthew 25:21',
    description:
      'Please join our church family in honoring the life and legacy of our beloved member, Susan Stafford, whose generosity and vision made this church website possible.',
    details: [
      {
        label: 'Funeral Service',
        date: 'Monday, December 28, 2026',
        time: 'Visitation at 10:00 AM • Service at 11:00 AM',
        location: 'Penwell-Gabel Funeral Home',
        address: '1321 SW 10th Ave, Topeka, KS 66604',
      },
      {
        label: 'Memorial Service',
        date: 'Saturday, January 2, 2027',
        time: '11:00 AM',
        location: 'High Prairie Church',
        note: 'Held here at HPC as requested by Susan',
      },
    ],
    buttonText: 'Visit Susan’s Memorial Page',
    buttonUrl: '/memorial/susan-stafford/',
  },
];

/**
 * Formats a Date object as YYYY-MM-DD in local time.
 */
function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks whether an inline notice is active on a given date.
 */
export function isNoticeActive(notice: InlineNoticeConfig, date = new Date()): boolean {
  if (!notice.enabled) return false;
  const key = toLocalDateKey(date);
  if (notice.startDate && key < notice.startDate) return false;
  if (notice.endDate && key > notice.endDate) return false;
  return true;
}

/**
 * Returns all inline notices active on a given date.
 */
export function getActiveNotices(date = new Date()): InlineNoticeConfig[] {
  return INLINE_NOTICES.filter((notice) => isNoticeActive(notice, date));
}
