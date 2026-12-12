/**
 * @stufftr/calendar/web
 *
 * Importing this module defines the calendar's elements and plugs them into the views
 * (`@stufftr/plugins/entities`):
 * - <str-calendar-agenda>: events of a date window or a month, by day
 * - <str-calendar-event>: one event by address, also the kind view of 31922/31923: a post
 *   linking an event shows it
 * - the `agenda` view of page sections (`sections` of a manifest)
 * - event actions on events made with calendar manifests: RSVP (<str-rsvp>), Add to calendar
 *   (<str-calendar-save>), `.ics` (<str-ics-download>)
 */

import { ALL_DAY_EVENT_KIND, TIMED_EVENT_KIND } from '@stufftr/plugin-date';
import {
  registerEventAction,
  registerKindView,
  registerSectionView,
} from '@stufftr/plugins/entities';
import { publishesCalendarEvents } from './calendars';

import './web/agenda';
import './web/calendarEvent';
import './web/rsvpButtons';
import './web/calendarSave';
import './web/icsDownload';
import './web/sectionAgenda';

registerKindView({
  kinds: [ALL_DAY_EVENT_KIND, TIMED_EVENT_KIND],
  tagName: 'str-calendar-event',
});
// A page section's `agenda` view (`sections` of a manifest), e.g. an artist's gigs
registerSectionView({ view: 'agenda', tagName: 'str-calendar-section-agenda' });
registerEventAction({ tagName: 'str-rsvp', matches: publishesCalendarEvents });
registerEventAction({ tagName: 'str-calendar-save', matches: publishesCalendarEvents });
registerEventAction({ tagName: 'str-ics-download', matches: publishesCalendarEvents });

export { NostrCalendarAgenda } from './web/agenda';
export { NostrCalendarDays } from './web/agendaDays';
export { type AgendaImageOptions, agendaImage, drawAgendaImage } from './web/agendaImage';
export { type AgendaMessages, DEFAULT_AGENDA_MESSAGES } from './web/agendaMessages';
export { NostrCalendarEvent } from './web/calendarEvent';
export { StrCalendarSave } from './web/calendarSave';
export { DEFAULT_CALENDAR_SAVE_MESSAGES } from './web/calendarMessages';
export { StrIcsDownload } from './web/icsDownload';
export { DEFAULT_ICS_MESSAGES, type IcsMessages } from './web/icsMessages';
export { StrRsvp } from './web/rsvpButtons';
export { NostrCalendarSectionAgenda } from './web/sectionAgenda';
export { DEFAULT_RSVP_MESSAGES, type RsvpMessages } from './web/rsvpMessages';
