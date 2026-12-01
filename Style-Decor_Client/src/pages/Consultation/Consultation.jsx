import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Clock, MapPin, Sparkles, Video, Building2 } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import useDefineRole from "../../hooks/useDefineRole";
import toast from "react-hot-toast";
import Swal from "sweetalert2";

const CONSULTATION_FEE = 2500;

const TIME_SLOTS = [
  "10:30 AM – 11:30 AM",
  "01:00 PM – 02:00 PM",
  "04:00 PM – 05:00 PM",
  "06:30 PM – 07:30 PM",
];

const Consultation = () => {
  const { user } = useAuth();
  const { isDemo } = useDefineRole();
  const axiosSecure = useAxiosSecure();
  const navigate = useNavigate();

  const [specialty, setSpecialty] = useState("Wedding Stage & Reception");
  const [serviceMode, setServiceMode] = useState("in-studio");
  const [bookingDate, setBookingDate] = useState("");
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [location, setLocation] = useState("StyleDecor Studio, Uttara Sector 4");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.email) {
      toast.error("Please sign in to schedule your consultation.");
      navigate("/auth/login", { state: "/consultation" });
      return;
    }
    if (isDemo) {
      toast.error("Read-only demo mode: sign up to schedule a live consultation.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await axiosSecure.post("/bookings", {
        packageName: `Design Consultation — ${specialty}`,
        serviceName: "On-Site Design Consultation",
        price: CONSULTATION_FEE,
        bookingDate,
        location: `${location} (${timeSlot})`,
        serviceMode,
        notes,
        userName: user.displayName || "Client",
      });

      if (res.data.insertedId) {
        await Swal.fire({
          icon: "success",
          title: "Consultation Scheduled!",
          text: "Complete payment in My Bookings to confirm your time slot.",
          timer: 2000,
          showConfirmButton: false,
        });
        navigate("/dashboard/my-bookings");
      }
    } catch {
      toast.error("Unable to schedule consultation. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-12">
      <title>Style Decor | Book Consultation</title>

      <div className="text-center mb-12">
        <span className="text-xs uppercase tracking-[0.3em] text-[#577F84] font-bold">
          1-on-1 Styling Session
        </span>
        <h1 className="text-3xl md:text-5xl font-serif italic text-slate-900 mt-3">
          Book a Design Consultation
        </h1>
        <p className="text-slate-600 mt-4 max-w-2xl mx-auto">
          Meet with a senior StyleDecor specialist either in our Uttara studio
          or on-site at your venue to plan color palettes, spatial layouts, and
          budgeting.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-[2.5rem] p-8 md:p-10 shadow-xl border border-slate-100 space-y-8"
      >
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-2">
              Project Specialty
            </label>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="select select-bordered w-full bg-slate-50 font-medium"
            >
              <option>Wedding Stage & Reception</option>
              <option>Home Interior Makeover</option>
              <option>Corporate & Brand Launch</option>
              <option>Birthday & Private Milestone</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-2">
              Consultation Mode
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setServiceMode("in-studio");
                  setLocation("StyleDecor Studio, Uttara Sector 4");
                }}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition ${
                  serviceMode === "in-studio"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <Building2 size={16} /> In-Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  setServiceMode("on-site");
                  setLocation("");
                }}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition ${
                  serviceMode === "on-site"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <Video size={16} /> On-Site Visit
              </button>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-2 flex items-center gap-1.5">
              <Calendar size={14} /> Preferred Date *
            </label>
            <input
              type="date"
              min={new Date().toISOString().split("T")[0]}
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              className="input input-bordered w-full bg-slate-50"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-2 flex items-center gap-1.5">
              <Clock size={14} /> Time Slot
            </label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="select select-bordered w-full bg-slate-50 font-medium"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-black uppercase text-slate-400 mb-2 flex items-center gap-1.5">
            <MapPin size={14} /> Meeting Address / Venue Location *
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Enter venue address or studio branch"
            className="input input-bordered w-full bg-slate-50"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-black uppercase text-slate-400 mb-2">
            Vision & Inspiration Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Tell us about your venue dimensions, guest count, or inspiration themes..."
            className="textarea textarea-bordered w-full bg-slate-50"
          />
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="text-sky-300" size={24} />
            <div>
              <p className="font-bold">Consultation Fee (100% Reducible on Booking)</p>
              <p className="text-xs text-slate-400">
                Credited toward your final decoration package upon confirmation
              </p>
            </div>
          </div>
          <p className="text-2xl font-black text-sky-300">
            ৳{CONSULTATION_FEE.toLocaleString()}
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary w-full btn-lg rounded-2xl font-bold shadow-lg shadow-primary/25"
        >
          {submitting ? "Scheduling..." : "Confirm Consultation Request"}
        </button>
      </form>
    </div>
  );
};

export default Consultation;
