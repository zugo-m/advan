// Lightweight calendar helpers: build Google Calendar URL and ICS content

export type CalendarEvent = {
  title: string;
  description?: string;
  start: Date; // local time
  end: Date;   // local time
  url?: string;
};

function pad(n: number){ return n.toString().padStart(2, '0'); }

// Convert local Date to YYYYMMDDTHHMMSS in UTC (Z) for ICS
function toICSDateUTC(d: Date){
  const z = new Date(d.getTime());
  const yyyy = z.getUTCFullYear();
  const mm = pad(z.getUTCMonth() + 1);
  const dd = pad(z.getUTCDate());
  const hh = pad(z.getUTCHours());
  const mi = pad(z.getUTCMinutes());
  const ss = pad(z.getUTCSeconds());
  return `${yyyy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

export function buildICS(evt: CalendarEvent){
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@ska`; // naive UID
  const dtStart = toICSDateUTC(evt.start);
  const dtEnd = toICSDateUTC(evt.end);
  const desc = (evt.description || '').replace(/\n/g, '\\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SCA//Learning Plan//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toICSDateUTC(new Date())}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${evt.title}`,
    `DESCRIPTION:${desc}${evt.url ? `\\n${evt.url}` : ''}`,
    evt.url ? `URL:${evt.url}` : undefined,
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean);
  return lines.join('\r\n');
}

// Build a Google Calendar event creation URL (uses local times converted to UTC format)
export function buildGoogleCalendarUrl(evt: CalendarEvent){
  const base = 'https://calendar.google.com/calendar/r/eventedit';
  const text = encodeURIComponent(evt.title);
  const details = encodeURIComponent([evt.description || '', evt.url || ''].filter(Boolean).join('\n'));
  const dates = `${toICSDateUTC(evt.start)}/${toICSDateUTC(evt.end)}`;
  return `${base}?text=${text}&details=${details}&dates=${dates}`;
}

// Build Outlook (Microsoft) web calendar event URL
export function buildOutlookCalendarUrl(evt: CalendarEvent){
  const base = 'https://outlook.live.com/calendar/0/action/compose';
  const subject = encodeURIComponent(evt.title);
  const body = encodeURIComponent([evt.description || '', evt.url || ''].filter(Boolean).join('\n'));
  const startdt = toICSDateUTC(evt.start); // Outlook accepts Z format
  const enddt = toICSDateUTC(evt.end);
  return `${base}?subject=${subject}&body=${body}&startdt=${startdt}&enddt=${enddt}`;
}
