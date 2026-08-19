/**
 * Scheduling Engine
 * Generates available time slots for a worker based on:
 * - Default weekly availability
 * - Availability exceptions (blocked / custom)
 * - Existing appointments
 */

import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  appointmentsCol,
  availabilityExceptionsCol,
  workersCol,
} from "@/lib/collections";
import {
  Appointment,
  AppointmentStatus,
  AvailabilityException,
  DayOfWeek,
  Worker,
} from "@/types/tenant";

export interface TimeSlot {
  start: string; // "HH:MM"
  end: string;
  available: boolean;
}

const DAY_MAP: Record<number, DayOfWeek> = {
  0: "sunday",
  1: "monday",
  2: "tuesday",
  3: "wednesday",
  4: "thursday",
  5: "friday",
  6: "saturday",
};

/** Returns "YYYY-MM-DD" from a Date */
function toDateStr(d: Date): string {
  return d.toISOString().split("T")[0];
}

/** Parses "HH:MM" into total minutes from midnight */
function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Formats minutes into "HH:MM" */
function fromMinutes(mins: number): string {
  const h = Math.floor(mins / 60).toString().padStart(2, "0");
  const m = (mins % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * Get available slots for a worker on a specific date for a given duration.
 * Slot granularity: 15 minutes.
 */
export async function getAvailableSlots(
  tenantId: string,
  workerId: string,
  date: Date,
  durationMinutes: number,
  slotGranularity = 15
): Promise<TimeSlot[]> {
  const dateStr = toDateStr(date);
  const dayOfWeek = DAY_MAP[date.getDay()];

  // Load worker
  const workerSnap = await getDocs(
    query(collection(db, workersCol(tenantId)), where("uid", "==", workerId))
  );
  if (workerSnap.empty) return [];
  const worker = workerSnap.docs[0].data() as Worker;

  const dayHours = worker.defaultAvailability?.[dayOfWeek];
  if (!dayHours?.open) return [];

  // Check exceptions
  const excSnap = await getDocs(
    query(
      collection(db, availabilityExceptionsCol(tenantId)),
      where("workerId", "==", workerId),
      where("date", "==", dateStr)
    )
  );

  let workStart = toMinutes(dayHours.start);
  let workEnd = toMinutes(dayHours.end);
  let blocked = false;

  for (const excDoc of excSnap.docs) {
    const exc = excDoc.data() as AvailabilityException;
    if (exc.type === "blocked") {
      blocked = true;
      break;
    }
    if (exc.type === "custom" && exc.start && exc.end) {
      workStart = toMinutes(exc.start);
      workEnd = toMinutes(exc.end);
    }
  }

  if (blocked) return [];

  // Load existing appointments for this worker on this specific day
  // using server-side date range filter to avoid fetching all-time appointments.
  // NOTE: Requires a composite Firestore index on (workerId, status, scheduledAt).
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const apptSnap = await getDocs(
    query(
      collection(db, appointmentsCol(tenantId)),
      where("workerId", "==", workerId),
      where("status", "in", ["scheduled", "arrived", "in_progress"]),
      where("scheduledAt", ">=", dayStart.toISOString()),
      where("scheduledAt", "<=", dayEnd.toISOString())
    )
  );

  // Build busy intervals
  const busyIntervals: { start: number; end: number }[] = [];
  for (const apptDoc of apptSnap.docs) {
    const appt = apptDoc.data() as Appointment;
    const apptDate = new Date(appt.scheduledAt);
    const startMins = apptDate.getHours() * 60 + apptDate.getMinutes();
    busyIntervals.push({
      start: startMins,
      end: startMins + appt.totalDurationMinutes,
    });
  }

  // Generate slots
  const slots: TimeSlot[] = [];
  for (
    let start = workStart;
    start + durationMinutes <= workEnd;
    start += slotGranularity
  ) {
    const end = start + durationMinutes;
    const overlaps = busyIntervals.some(
      (b) => start < b.end && end > b.start
    );
    slots.push({
      start: fromMinutes(start),
      end: fromMinutes(end),
      available: !overlaps,
    });
  }

  return slots;
}

/** Create a new appointment after validating no conflicts. */
export async function createAppointment(
  tenantId: string,
  data: Omit<Appointment, "id" | "createdAt" | "updatedAt" | "status">
): Promise<string> {
  // Double-check availability
  const date = new Date(data.scheduledAt);
  const slots = await getAvailableSlots(
    tenantId,
    data.workerId,
    date,
    data.totalDurationMinutes
  );

  const slotTime = `${date.getHours().toString().padStart(2, "0")}:${date
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;
  const slot = slots.find((s) => s.start === slotTime);

  if (!slot?.available) {
    throw new Error("Selected time slot is no longer available.");
  }

  const now = new Date().toISOString();
  const ref = await addDoc(collection(db, appointmentsCol(tenantId)), {
    ...data,
    tenantId,
    status: "scheduled" as AppointmentStatus,
    createdAt: now,
    updatedAt: now,
  });

  return ref.id;
}

/** Update appointment status. */
export async function updateAppointmentStatus(
  tenantId: string,
  appointmentId: string,
  status: AppointmentStatus
): Promise<void> {
  const updates: Partial<Appointment> & { updatedAt: string } = {
    status,
    updatedAt: new Date().toISOString(),
  };
  if (status === "completed") {
    updates.completedAt = new Date().toISOString();
  }
  await updateDoc(
    doc(db, appointmentsCol(tenantId), appointmentId),
    updates as Record<string, unknown>
  );
}
