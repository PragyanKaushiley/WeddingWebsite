/** The shape of the page's text and links (`SiteContent`) and of its ordered sections (`PageLayout`). */

/** Text with optional inline links, e.g. ['Take the ', { text: 'Airport Express', href: '…' }, ' to …'] */
export type Rich = (string | { text: string; href: string })[]

export interface Seo {
  title: string
  description: string
  ogTitle: string
  ogDescription: string
}

export interface Brand {
  /** Short monogram used in the header, footer and intro crest, e.g. ['P', 'U'] */
  monogram: [string, string]
  /** Accessible label for the header wordmark */
  homeLabel: string
}

export interface NavItem {
  label: string
  href: string
  /** Highlights the item as the primary call to action */
  cta?: boolean
}

export interface HeroContent {
  eyebrow: string
  names: [string, string]
  dateLine: [string, string]
  portraitAlt: string
  /** Names the two gesture buttons as a group for screen readers */
  controlsLabel: string
  blessLabel: string
  flowersLabel: string
}

export interface CountdownContent {
  title: string
  titleAccent: string
  /** ISO timestamp the clock counts down to */
  target: string
  doneTitle: string
  units: [string, string, string, string]
}

export interface InvitationContent {
  eyebrow: string
  title: string
  titleAccent: string
  paragraphs: string[]
  link: { label: string; href: string }
  imageAlt: string
}

export interface ScheduleEvent {
  /** ISO timestamp, including the time zone */
  at: string
  /** Time as shown to guests */
  time: string
  name: string
  description: string
}

export interface ScheduleDay {
  number: string
  /** ISO date */
  date: string
  dateLabel: string
  title: string
  events: ScheduleEvent[]
}

export interface CelebrationsContent {
  eyebrow: string
  title: string
  titleAccent: string
  intro: string
  /** Kept on one line after the intro */
  timeZone: string
  days: ScheduleDay[]
}

export interface InterludeContent {
  ariaLabel: string
  line: string
  accent: string
}

export interface Airport {
  code: string
  name: string
  travelTime: string
  car: Rich
  train: Rich
  bus: Rich
  directions: { label: string; href: string }
}

export interface VenueContent {
  imageAlt: string
  eyebrow: string
  title: string
  titleAccent: string
  addressLines: [string, string]
  mapsButton: { label: string; href: string }
  calendarLink: { label: string; href: string; filename: string }
  note: string
  websiteLink: { label: string; href: string }
  airports: {
    title: string
    intro: string
    items: Airport[]
    note: string
    noteLink: { label: string; href: string }
  }
}

export interface RsvpContent {
  eyebrow: string
  title: string
  titleAccent: string
  body: string
  signature: [string, string]
  note: string
  whatsapp: { number: string; display: string; fallbackText: string; label: string }
  labels: {
    guestDetails: string
    fullName: string
    phone: string
    phoneMissing: string
    phoneError: string
    attendance: string
    attendanceQuestion: string
    yes: string
    no: string
    party: string
    solo: string
    withGuests: string
    additional: string
    guestCount: string
    guestCountHint: string
    guestName: string
    submit: string
    nameError: string
    nameInvalid: string
    attendanceError: string
    partyError: string
    guestCountError: string
  }
  messages: {
    greeting: string
    declined: string
    singular: string
    plural: string
    guestSingular: string
    guestPlural: string
  }
  drawer: {
    saving: string
    savedTitle: string
    savedBody: string
    share: string
    dismiss: string
    failedTitle: string
    failedBody: string
    retry: string
    sendInstead: string
    close: string
  }
}

export interface FooterContent {
  dateLine: string
  topLabel: string
}

export interface UiStrings {
  skipToContent: string
  skipIntro: string
  pauseMotion: string
  resumeMotion: string
  replayGesture: string
  backToTop: string
  mainNav: string
}

export interface SiteContent {
  seo: Seo
  brand: Brand
  ui: UiStrings
  nav: NavItem[]
  hero: HeroContent
  countdown: CountdownContent
  invitation: InvitationContent
  celebrations: CelebrationsContent
  interlude: InterludeContent
  venue: VenueContent
  rsvp: RsvpContent
  footer: FooterContent
  /** Read out by screen readers with each gesture; `next` when it has to wait for the other one */
  scenes: { bless: string; flowers: string; next: { bless: string; flowers: string } }
}

/** Section kinds the page knows how to render. Add a key here and in the registry to add a new kind. */
export type SectionType = 'hero' | 'countdown' | 'invitation' | 'celebrations' | 'interlude' | 'venue' | 'rsvp'

export interface SectionConfig {
  /** Stable id, used as the React key */
  id: string
  type: SectionType
  /** Hidden sections are not rendered */
  visible: boolean
}

export type PageLayout = SectionConfig[]
