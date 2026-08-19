"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { appointmentsCol, servicesCol, workersCol } from "@/lib/collections";
import { Appointment, ClientProfile, Service, Worker } from "@/types/tenant";
import { createAppointment, getAvailableSlots, TimeSlot } from "@/engines/scheduling";

export default function ClientSchedulePage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile } = useAuth();
  const { tenant } = useTenant();
  const client = profile as ClientProfile | null;

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);

  // Booking flow state
  const [showBooking, setShowBooking] = useState(false);
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");

  useEffect(() => {
    if (!tenant || !client) return;
    Promise.all([
      getDocs(query(collection(db, appointmentsCol(tenant.id)), where("clientId", "==", client.id), orderBy("scheduledAt", "desc"))),
      getDocs(query(collection(db, servicesCol(tenant.id)), where("active", "==", true))),
      getDocs(query(collection(db, workersCol(tenant.id)), where("active", "==", true))),
    ]).then(([apptSnap, svcSnap, workerSnap]) => {
      setAppointments(apptSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Appointment)));
      setServices(svcSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Service)));
      setWorkers(workerSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Worker)));
    });
  }, [tenant, client]);

  const totalDuration = selectedServices.reduce((s, sv) => s + sv.durationMinutes, 0);
  const totalPrice = selectedServices.reduce((s, sv) => s + sv.price, 0);

  async function loadSlots() {
    if (!selectedWorker || !selectedDate || totalDuration === 0) return;
    const date = new Date(selectedDate + "T12:00:00");
    const available = await getAvailableSlots(tenant!.id, selectedWorker.uid, date, totalDuration);
    setSlots(available);
    setSelectedSlot(null);
  }

  useEffect(() => { loadSlots(); }, [selectedWorker, selectedDate, totalDuration]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleBook() {
    if (!client || !tenant || !selectedWorker || !selectedSlot) return;
    setBooking(true);
    setBookingError("");
    try {
      const [h, m] = selectedSlot.start.split(":").map(Number);
      const apptDate = new Date(selectedDate + "T12:00:00");
      apptDate.setHours(h, m, 0, 0);
      await createAppointment(tenant.id, {
        tenantId: tenant.id,
        clientId: client.id,
        clientName: client.name,
        workerId: selectedWorker.uid,
        workerName: selectedWorker.name,
        serviceIds: selectedServices.map((s) => s.id),
        serviceNames: selectedServices.map((s) => s.name),
        totalDurationMinutes: totalDuration,
        totalPrice,
        scheduledAt: apptDate.toISOString(),
      });
      setShowBooking(false);
      setSelectedServices([]);
      setSelectedWorker(null);
      setSelectedDate("");
      setSlots([]);
      setSelectedSlot(null);
      // Reload appointments
      const snap = await getDocs(query(collection(db, appointmentsCol(tenant.id)), where("clientId", "==", client.id), orderBy("scheduledAt", "desc")));
      setAppointments(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Appointment)));
    } catch (err) {
      setBookingError((err as Error).message);
    } finally {
      setBooking(false);
    }
  }

  if (!client || !tenant) return null;

  const upcoming = appointments.filter((a) => a.status === "scheduled" || a.status === "arrived");
  const past = appointments.filter((a) => a.status === "completed" || a.status === "canceled");

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Schedule 📅</h1>
        <button onClick={() => setShowBooking(true)} className="btn-primary text-sm">+ Book Appointment</button>
      </div>

      {/* Upcoming */}
      <div>
        <h2 className="font-semibold text-gray-700 mb-3">Upcoming</h2>
        {upcoming.length === 0 ? (
          <p className="text-gray-400 text-sm">No upcoming appointments.</p>
        ) : (
          <div className="space-y-3">
            {upcoming.map((a) => <ApptCard key={a.id} appt={a} />)}
          </div>
        )}
      </div>

      {/* Past */}
      {past.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-700 mb-3">Past Appointments</h2>
          <div className="space-y-3">
            {past.map((a) => <ApptCard key={a.id} appt={a} past />)}
          </div>
        </div>
      )}

      {/* Booking modal */}
      {showBooking && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto" onClick={() => setShowBooking(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl mt-10" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold text-xl mb-5">Book Appointment</h2>

            {/* Services */}
            <div className="mb-4">
              <p className="font-medium text-sm mb-2">Select Services</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {services.map((svc) => {
                  const checked = selectedServices.some((s) => s.id === svc.id);
                  return (
                    <label key={svc.id} className="flex items-center gap-3 border rounded-xl px-3 py-2 cursor-pointer hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setSelectedServices(checked
                            ? selectedServices.filter((s) => s.id !== svc.id)
                            : [...selectedServices, svc]
                          );
                        }}
                        className="accent-primary"
                      />
                      <div className="flex-1 text-sm">
                        <span className="font-medium">{svc.name}</span>
                        <span className="text-gray-400 ml-2">{svc.durationMinutes}min · ${svc.price}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
              {selectedServices.length > 0 && (
                <p className="text-xs text-gray-500 mt-2">Total: {totalDuration}min · ${totalPrice.toFixed(2)}</p>
              )}
            </div>

            {/* Worker */}
            <div className="mb-4">
              <p className="font-medium text-sm mb-2">Select Worker</p>
              <select
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                value={selectedWorker?.id ?? ""}
                onChange={(e) => setSelectedWorker(workers.find((w) => w.id === e.target.value) ?? null)}
              >
                <option value="">— Choose a worker —</option>
                {workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>

            {/* Date */}
            <div className="mb-4">
              <p className="font-medium text-sm mb-2">Select Date</p>
              <input
                type="date"
                value={selectedDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Slots */}
            {slots.length > 0 && (
              <div className="mb-4">
                <p className="font-medium text-sm mb-2">Available Slots</p>
                <div className="grid grid-cols-4 gap-2">
                  {slots.filter((s) => s.available).map((s) => (
                    <button
                      key={s.start}
                      onClick={() => setSelectedSlot(s)}
                      className={`py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                        selectedSlot?.start === s.start ? "bg-primary text-white border-primary" : "border-gray-200 hover:border-primary"
                      }`}
                    >
                      {s.start}
                    </button>
                  ))}
                  {slots.every((s) => !s.available) && (
                    <p className="col-span-4 text-sm text-gray-400">No available slots on this day.</p>
                  )}
                </div>
              </div>
            )}

            {bookingError && <p className="text-red-500 text-sm mb-3">{bookingError}</p>}

            <div className="flex gap-3">
              <button onClick={() => setShowBooking(false)} className="flex-1 border rounded-xl py-2.5 text-sm">Cancel</button>
              <button
                onClick={handleBook}
                disabled={!selectedSlot || selectedServices.length === 0 || booking}
                className="flex-1 btn-primary disabled:opacity-50"
              >
                {booking ? "Booking…" : "Confirm Booking"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ApptCard({ appt, past = false }: { appt: Appointment; past?: boolean }) {
  return (
    <div className={`bg-white border rounded-2xl p-4 shadow-sm ${past ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium text-sm">{appt.serviceNames.join(", ")}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(appt.scheduledAt).toLocaleString()} · with {appt.workerName}
          </p>
          <p className="text-xs text-gray-400">{appt.totalDurationMinutes} min · ${appt.totalPrice.toFixed(2)}</p>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          appt.status === "scheduled" ? "bg-blue-100 text-blue-700" :
          appt.status === "completed" ? "bg-green-100 text-green-700" :
          appt.status === "canceled" ? "bg-red-100 text-red-600" :
          "bg-gray-100 text-gray-600"
        }`}>
          {appt.status}
        </span>
      </div>
    </div>
  );
}
