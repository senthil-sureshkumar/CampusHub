export interface CalendarMeeting {
  title?: string;
  /** YYYY-MM-DD */
  date?: string;
  /** HH:MM */
  startTime?: string;
  endTime?: string;
  description?: string;
  location?: string;
  attendees?: string[];
}

export function buildGoogleCalendarUrl(meeting: CalendarMeeting) {
  const fmt = (dateStr?: string, timeStr?: string) => {
    if (!dateStr || !timeStr) return '';
    // Format: dateStr="YYYY-MM-DD", timeStr="HH:MM"
    return dateStr.replace(/-/g, '') + 'T' + timeStr.replace(':', '') + '00';
  };

  const start = fmt(meeting.date, meeting.startTime);
  let end = fmt(meeting.date, meeting.endTime);

  // If no end time, default to 1 hour after start
  if (start && !end) {
    try {
      const st = new Date(`${meeting.date}T${meeting.startTime}`);
      st.setHours(st.getHours() + 1);
      const tzOffset = st.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(st.getTime() - tzOffset)).toISOString().slice(0, 19).replace(/[-:]/g, '');
      end = localISOTime;
    } catch {
      end = start;
    }
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: meeting.title || '',
    dates: `${start}/${end}`,
    details: meeting.description || '',
    location: meeting.location || '',
  });

  if (meeting.attendees?.length) {
    params.append('add', meeting.attendees.join(','));
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
