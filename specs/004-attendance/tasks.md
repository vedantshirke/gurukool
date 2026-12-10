# 004 — Tasks

- [x] T-1 Shared: `rules/calendar.ts` + tests; holiday / class-change / absent messages (en/mr/hi) — AC-004.1–.8
- [x] T-2 Repos: `attendance.forStudent`, `calendar.range/remove/restore`, class-change replace, leave rewrites marks;
      contract cases; debug "Seed calendar & attendance"; `lib/calendar.ts` month grid — AC-004.2, .5, .8
- [x] T-3 G22 Attendance: hook, rows, P/A toggle, counts, save/update, day navigation, batch pick (`G22-Attendance.tsx`) — AC-004.1, .2
- [x] T-4 G22 states (not a class day, holiday, cancelled, moved/extra, no batches, no students, unsaved changes) and
      absence messages — AC-004.3, .4
- [x] T-5 G23 Calendar: month grid with dots, Coming up, selected day, month nav, Remove + Undo (`G23-Calendar.tsx`) — AC-004.5
- [x] T-6 G24/G25 Add to calendar: My leave (dates, batches, preview, share) and Student leave (student search, locked
      from G19) — AC-004.6, .7
- [x] T-7 G26 Change a class: next classes, new time / cancel / extra, preview, share (`G26-ClassChange.tsx`) — AC-004.8
- [x] T-8 G19: attendance this month, Add leave, on-leave chip — AC-004.9
- [ ] T-9 Web pass at 360×800 (en/mr) and device check in Expo Go — AC-004.10 *(web pass done; device check open)*

## Notes
- T-1: message helpers (`messageDates`, `messageDay`, `messageTime`, `messageTimeRange`, `messageBatches`, `joinList`)
  live in `rules/messages.ts` so the server can render the same text in spec 104. `MessageVars` fields other than
  `class` became optional; a `{resume}` line is dropped like a `{link}` line when its value is missing. Marathi says
  दुपारी until 5 pm, Hindi दोपहर until 4 pm. A `newTime` change on a day the batch doesn't meet still counts as moved
  (G26 offers Extra class for those days). The design's dates ("Tue 18 Nov", "22 Sat") are a day off from the real
  2026 calendar; tests use real weekdays.
- T-3/T-4: one screen file holds the list and its day states, so they landed in one commit. The Figma
  `AttendanceRow` (spec 000) is reused as is. New copy `common.weekdaysLong` for "No English class on Wednesdays".
  A saved day whose class is "none" still shows its list (the tutor took it anyway). "Told ✓" is per visit.
- T-5: month grid cells are 1/7 of the card width (~45 dp at 360) by 48 dp tall — just under 48 wide; noted for the
  device pass. Dots use accent (holiday), info (leave) and ink (class change). A holiday range shows "24 December –
  26 December" in its meta.
- T-6: `WhatsAppBubble` moved from `features/fees` to `features/shared` (G10 and G24 use it). `DateField` gained `min`.
  New `Segmented` control in `features/calendar/components` (48 dp segments). The share sheet opens after the sheet
  closes; `notifyParents` is true whenever the tutor chose "Save and share" (Android's share result is unreliable).
- T-7: validation shows after the first save attempt and then follows the form. New time must differ from the
  batch's usual time; New time and Cancel need a day the batch meets; Extra class needs a day it doesn't. "Another
  date…" covers classes beyond the next six.
- T-9 web pass (10 Dec 2026, 360×800, en + mr), with "Sign in as Sunita" + "Seed calendar & attendance": G22
  (default batch, mark absent, save → Saved ✓ + "Tell Om's parent", previous day already saved) → G23 (dots,
  legend, Coming up: holiday, leave, class change) → G24 (My leave preview, parent count) → G25 (student search) →
  G26 (next six classes, preview, times) → G19 ("8 of 8 classes", Add leave). Fixed: G24/G25 From and To sat side
  by side and cut the date to "10 Dec…" — now stacked. Marathi `calendar.title` was "दिनदर्शिका" while the tab says
  "कॅलेंडर" — the screen title now matches the tab. Group messages (holiday, class change) follow the tutor's
  message language, which is English in the seed; spec 005 (G31) lets the tutor change it.
  Known: G26's preview shows the usual time until a new one is picked (the save explains why it can't save).
  Still to do in Expo Go on a phone: the share sheet → WhatsApp group, the date/time pickers, Hindi, 1.3× font,
  TalkBack.
