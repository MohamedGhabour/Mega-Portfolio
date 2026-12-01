# Booking Management

---

## Overview

The booking management section allows the admin to:
- View all booking requests
- Confirm or cancel pending bookings
- Configure available working hours
- Block specific dates

---

## Booking States

```
PENDING → CONFIRMED → COMPLETED
        ↓
     CANCELLED
```

| State | Meaning |
|-------|---------|
| `pending` | Visitor submitted, awaiting admin action |
| `confirmed` | Admin confirmed — visitor notified |
| `cancelled` | Admin or visitor cancelled — visitor notified |
| `completed` | Past booking, manually marked by admin |

---

## Booking List UI

The booking list shows:
- Visitor name and email
- Service requested
- Requested date/time (in owner's timezone)
- Status badge
- Created at

Filters: status, date range, service. Default view: pending bookings sorted by date (soonest first).

---

## Confirm and Cancel Flow

```typescript
// pages/bookings/booking-actions.tsx

function ConfirmBookingButton({ booking }) {
  const confirmMutation = useMutation({
    mutationFn: (id: string) => adminApiClient.post(`/bookings/${id}/confirm`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      toast.success('Booking confirmed. Visitor notified by email.')
    },
  })

  return (
    <Button
      variant="primary"
      onClick={() => confirmMutation.mutate(booking.id)}
      loading={confirmMutation.isPending}
    >
      Confirm
    </Button>
  )
}
```

```
POST /api/v1/bookings/:id/confirm   → confirms booking, sends visitor email
POST /api/v1/bookings/:id/cancel    → cancels booking, sends visitor email
  Body: { reason?: string }
```

---

## Working Hours Configuration

The admin configures which hours are available for booking, per day of week.

```typescript
interface WorkingHours {
  timezone: string            // e.g., 'Africa/Cairo'
  schedule: DaySchedule[]
}

interface DaySchedule {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6  // 0=Sunday
  enabled: boolean
  slots: TimeRange[]
}

interface TimeRange {
  start: string   // 'HH:MM' in owner's timezone
  end: string     // 'HH:MM'
}
```

Example configuration:
```json
{
  "timezone": "Africa/Cairo",
  "schedule": [
    { "dayOfWeek": 1, "enabled": true, "slots": [{ "start": "09:00", "end": "12:00" }, { "start": "14:00", "end": "17:00" }] },
    { "dayOfWeek": 2, "enabled": true, "slots": [{ "start": "09:00", "end": "17:00" }] },
    { "dayOfWeek": 0, "enabled": false, "slots": [] }
  ]
}
```

```
GET  /api/v1/settings/working-hours    → get current schedule
PUT  /api/v1/settings/working-hours    → update schedule
```

---

## Blocked Dates

The admin can block specific dates (vacations, holidays, unavailability):

```typescript
interface BlockedDate {
  id: string
  date: string        // YYYY-MM-DD
  reason?: string     // optional — shown to admin only
}
```

```
GET    /api/v1/settings/blocked-dates           → list blocked dates
POST   /api/v1/settings/blocked-dates           → add blocked date
DELETE /api/v1/settings/blocked-dates/:id       → remove blocked date
```

The admin UI shows a calendar where blocked dates are highlighted in red. Clicking a date toggles its blocked status.

---

## Booking Detail View

Each booking has a detail panel showing:
- Visitor information (name, email, timezone)
- Requested service and time (in both owner and visitor timezones)
- Visitor's message
- Status history
- Action buttons (confirm/cancel for pending bookings)
- Notes field (admin-only internal notes)

---

## Related Documents

- [docs/01-FRONTEND/BOOKING_INTEGRATION.md](../01-FRONTEND/BOOKING_INTEGRATION.md) — Visitor booking flow
- [docs/03-BACKEND/MODULE_CONTRACTS.md](../03-BACKEND/MODULE_CONTRACTS.md) — Booking API contracts
