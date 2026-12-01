# Booking Integration

This document defines the frontend booking flow: availability display, form architecture, timezone handling, and submission.

---

## Overview

The booking page (`/en/book`) allows visitors to request a consultation. The flow:

1. Select a service
2. Select a date
3. Select a time slot
4. Enter contact details
5. Submit and receive confirmation

The booking page uses SSR (not SSG) because slot availability is real-time.

---

## Component Architecture

```
features/booking/
├── booking-wizard.tsx          # Client Component — orchestrates all steps
├── service-selector.tsx        # Step 1: select service
├── availability-calendar.tsx   # Step 2: select date (shows available/unavailable days)
├── slot-picker.tsx             # Step 3: select time slot
├── booking-details-form.tsx    # Step 4: name, email, message, timezone
├── booking-confirmation.tsx    # Success state
└── booking-error.tsx           # Error state
```

The entire wizard is a single Client Component. The initial page (SSR) renders the wizard shell; slot data is fetched client-side via TanStack Query.

---

## Service Selector

Services are fetched on page load (SSR — services change rarely):

```typescript
// app/[locale]/book/page.tsx
export const dynamic = 'force-dynamic'

export default async function BookPage({ params }) {
  const services = await fetchActiveServices(params.locale)
  return <BookingWizard initialServices={services} locale={params.locale} />
}
```

---

## Availability Calendar

Shows a monthly calendar. Each day is marked as available or unavailable based on the owner's working hours and existing bookings.

```typescript
// features/booking/availability-calendar.tsx
'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'

type MonthAvailability = Record<string, boolean>  // 'YYYY-MM-DD' → hasSlots

function useMonthAvailability(year: number, month: number, serviceId: string) {
  return useQuery({
    queryKey: ['availability', 'month', year, month, serviceId],
    queryFn: () =>
      apiClient.get<MonthAvailability>(
        `/bookings/availability/month?year=${year}&month=${month}&service=${serviceId}`
      ),
    staleTime: 60 * 1000,  // 1 minute
  })
}
```

Days with no available slots are rendered as disabled (not clickable, visually muted).

---

## Slot Picker

After a date is selected, available time slots are fetched:

```typescript
function useTimeSlots(date: string, serviceId: string) {
  return useQuery({
    queryKey: ['availability', 'slots', date, serviceId],
    queryFn: () =>
      apiClient.get<TimeSlot[]>(
        `/bookings/slots?date=${date}&service=${serviceId}`
      ),
    enabled: !!date && !!serviceId,
    staleTime: 30 * 1000,  // slots go stale quickly
  })
}
```

Each slot shows the time in the visitor's local timezone (see Timezone Handling below).

---

## Timezone Handling

Time slots are stored in UTC on the backend. The frontend converts them to the visitor's local timezone for display.

```typescript
// utils/timezone.ts

// Get visitor's timezone (browser API)
export function getVisitorTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
  // Returns: 'America/New_York', 'Asia/Cairo', 'Europe/London', etc.
}

// Format a UTC time slot for display in visitor's timezone
export function formatSlotTime(utcIsoString: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  }).format(new Date(utcIsoString))
}

// Format date for display
export function formatSlotDate(utcIsoString: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(new Date(utcIsoString))
}
```

The timezone is detected on mount and displayed to the visitor:

```tsx
<p className="text-sm text-text-secondary">
  Times shown in your timezone: {formatTimezoneLabel(visitorTimezone)}
  {/* e.g., "Times shown in your timezone: Cairo (UTC+2)" */}
</p>
```

The booking submission includes the visitor's timezone so the backend can store it and include it in confirmation emails:

```typescript
{
  serviceId: 'service-id',
  slotId: 'slot-id',
  visitorTimezone: 'Africa/Cairo',
  name: 'Visitor Name',
  email: 'visitor@example.com',
  message: 'Optional message',
}
```

---

## Booking Details Form

```typescript
// features/booking/booking-details-form.tsx
'use client'

const bookingDetailsSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  message: z.string().max(500).optional(),
})

export function BookingDetailsForm({ onSubmit }: { onSubmit: (data: BookingDetailsData) => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(bookingDetailsSchema),
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <label htmlFor="booking-name">Full name</label>
      <input id="booking-name" {...register('name')} aria-describedby="booking-name-error" />
      {errors.name && <span id="booking-name-error" role="alert">{errors.name.message}</span>}
      
      {/* email and message fields */}
    </form>
  )
}
```

---

## Submission and Confirmation Flow

```typescript
// features/booking/booking-wizard.tsx
'use client'

import { useMutation } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'

type BookingStep = 'service' | 'date' | 'slot' | 'details' | 'confirmation' | 'error'

export function BookingWizard({ initialServices, locale }) {
  const [step, setStep] = useState<BookingStep>('service')
  const [selection, setSelection] = useState<BookingSelection>({})

  const mutation = useMutation({
    mutationFn: (data: BookingRequest) => apiClient.post('/bookings', data),
    onSuccess: () => setStep('confirmation'),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        // Slot was taken between selection and submission
        // Reset to slot picker with fresh data
        setStep('slot')
        // Invalidate slot cache
      } else {
        setStep('error')
      }
    },
  })

  // Render step based on current state
  return (
    <div>
      {step === 'service' && <ServiceSelector services={initialServices} onSelect={...} />}
      {step === 'date' && <AvailabilityCalendar ... />}
      {step === 'slot' && <SlotPicker ... />}
      {step === 'details' && <BookingDetailsForm onSubmit={(details) => mutation.mutate({ ...selection, ...details })} />}
      {step === 'confirmation' && <BookingConfirmation />}
      {step === 'error' && <BookingError onRetry={() => setStep('details')} />}
    </div>
  )
}
```

---

## Loading and Error States

| State | UI |
|-------|-----|
| Loading month availability | Skeleton calendar |
| Loading time slots | Skeleton slot grid |
| No slots available | "No availability on this date. Please select another date." |
| Submission in progress | Submit button disabled with loading indicator |
| Slot conflict (409) | "This slot is no longer available. Please choose another time." — resets to slot selection |
| Generic error | "Booking failed. Please try again." with retry button |
| Success | Confirmation screen with booking reference and "Check your email" message |

---

## Related Documents

- [docs/02-ADMIN-PANEL/BOOKING_MANAGEMENT.md](../02-ADMIN-PANEL/BOOKING_MANAGEMENT.md) — Admin booking management
- [docs/03-BACKEND/MODULE_CONTRACTS.md](../03-BACKEND/MODULE_CONTRACTS.md) — Booking API contracts
