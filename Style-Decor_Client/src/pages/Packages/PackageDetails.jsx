import React, { useState } from "react";
import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import useAxiosPublic from "../../hooks/useAxiosPublic";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import useAuth from "../../hooks/useAuth";
import useDefineRole from "../../hooks/useDefineRole";
import {
  ADDON_OPTIONS,
  GUEST_TIERS,
  calculatePackageQuote,
} from "../../utils/pricing";
import toast from "react-hot-toast";
import Swal from "sweetalert2";

const PackageDetails = () => {
  const { id } = useParams();
  const axiosPublic = useAxiosPublic();
  const axiosSecure = useAxiosSecure();
  const { user } = useAuth();
  const { isDemo } = useDefineRole();
  const navigate = useNavigate();
  const location = useLocation();

  const [serviceMode, setServiceMode] = useState("on-site");
  const [guestTier, setGuestTier] = useState("intimate");
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [bookingDate, setBookingDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    data: pkg,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["package-details", id],
    queryFn: async () => {
      const res = await axiosPublic.get(`/packages/${id}`);
      return res.data;
    },
  });

  const toggleAddon = (name) => {
    setSelectedAddons((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 grid lg:grid-cols-2 gap-10">
        <div className="h-[420px] rounded-3xl bg-white/70 animate-pulse" />
        <div className="h-[420px] rounded-3xl bg-white/70 animate-pulse" />
      </div>
    );
  }

  if (isError || !pkg) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-serif font-bold text-slate-800 mb-3">
          Package Not Found
        </h2>
        <p className="text-slate-500 mb-6">
          This decoration package may have been updated or removed.
        </p>
        <Link to="/packages" className="btn btn-primary rounded-xl">
          Browse All Packages
        </Link>
      </div>
    );
  }

  const totalQuote = calculatePackageQuote({
    basePrice: pkg.price,
    guestTier,
    addons: selectedAddons,
  });

  const handleBookPackage = async (e) => {
    e.preventDefault();
    if (!user?.email) {
      toast.error("Please sign in to reserve this package.");
      navigate("/auth/login", { state: location.pathname });
      return;
    }
    if (isDemo) {
      toast.error("Read-only demo mode: sign up for a free account to place live reservations.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await axiosSecure.post("/bookings", {
        packageId: pkg._id,
        packageName: pkg.package_name,
        serviceName: pkg.parent_service || "Event Decoration",
        price: totalQuote,
        bookingDate,
        location:
          serviceMode === "in-studio"
            ? `StyleDecor Studio (Uttara) — ${eventLocation}`
            : eventLocation,
        serviceMode,
        guestTier,
        addons: selectedAddons,
        notes,
        userName: user.displayName || "Client",
      });

      if (res.data.insertedId) {
        await Swal.fire({
          icon: "success",
          title: "Custom Package Reserved!",
          text: `Total investment: ৳${totalQuote.toLocaleString()}. Proceed to payment in My Bookings.`,
          timer: 2000,
          showConfirmButton: false,
        });
        navigate("/dashboard/my-bookings");
      }
    } catch {
      toast.error("Could not place booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10">
      <title>{`Style Decor | ${pkg.package_name}`}</title>

      <Link
        to="/packages"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-primary mb-6"
      >
        <ArrowLeft size={16} /> Back to Packages
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Visuals & Inclusions */}
        <div className="lg:col-span-7 space-y-8">
          <div className="relative rounded-[2rem] overflow-hidden shadow-xl border border-white">
            <img
              src={pkg.image}
              alt={pkg.package_name}
              className="w-full h-[380px] md:h-[440px] object-cover"
            />
            <div className="absolute top-5 left-5 badge badge-primary px-4 py-3 font-bold uppercase text-xs">
              {pkg.parent_service || "Curated Package"}
            </div>
          </div>

          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-serif italic text-slate-900">
                  {pkg.package_name}
                </h1>
                <p className="text-slate-500 mt-2 leading-relaxed">
                  {pkg.description}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase font-bold text-slate-400">
                  Base Rate
                </p>
                <p className="text-2xl font-black text-primary">
                  ৳{Number(pkg.price || 0).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 pt-4 border-t border-slate-100 text-sm text-slate-600">
              <span className="flex items-center gap-2 font-medium">
                <Clock size={16} className="text-primary" />{" "}
                {pkg.delivery_time || "24–48 Hours Setup"}
              </span>
              <span className="flex items-center gap-2 font-medium">
                <Sparkles size={16} className="text-primary" /> Dedicated Lead Stylist
              </span>
            </div>

            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 mb-3">
                Included Deliverables
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {(pkg.features || []).map((feature, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 p-3 bg-slate-50 rounded-xl text-sm text-slate-700"
                  >
                    <CheckCircle2 size={16} className="text-green-500 shrink-0" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Interactive Quote & Booking Configurator */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleBookPackage}
            className="bg-white rounded-[2rem] p-7 md:p-8 shadow-xl border border-slate-100 space-y-6 sticky top-24"
          >
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest text-primary">
                Interactive Configurator
              </span>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                Customize Your Quote
              </h2>
            </div>

            {/* Service Mode */}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                Service Mode
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "on-site", label: "On-Site Decor" },
                  { id: "in-studio", label: "In-Studio Preview" },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setServiceMode(mode.id)}
                    className={`py-3 px-4 rounded-xl text-sm font-bold border transition ${
                      serviceMode === mode.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guest Tier */}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                <Users size={14} /> Guest / Venue Scale
              </label>
              <div className="space-y-2">
                {GUEST_TIERS.map((tier) => (
                  <label
                    key={tier.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                      guestTier === tier.id
                        ? "border-primary bg-primary/5"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="guestTier"
                        checked={guestTier === tier.id}
                        onChange={() => setGuestTier(tier.id)}
                        className="radio radio-primary radio-sm"
                      />
                      <span className="text-sm font-semibold text-slate-700">
                        {tier.label}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-400">
                      {tier.multiplier === 1
                        ? "Base"
                        : `+${Math.round((tier.multiplier - 1) * 100)}%`}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Optional Add-ons */}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                Signature Add-ons
              </label>
              <div className="space-y-2">
                {ADDON_OPTIONS.map((addon) => {
                  const checked = selectedAddons.includes(addon.name);
                  return (
                    <label
                      key={addon.name}
                      className={`flex items-start justify-between p-3 rounded-xl border cursor-pointer transition ${
                        checked
                          ? "border-primary bg-primary/5"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.name)}
                          className="checkbox checkbox-primary checkbox-sm mt-0.5"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-700">
                            {addon.name}
                          </p>
                          <p className="text-[11px] text-slate-400">{addon.desc}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-primary shrink-0">
                        +৳{addon.price.toLocaleString()}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Date & Venue */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1">
                  <Calendar size={13} /> Event Date *
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="input input-bordered w-full bg-slate-50 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5 flex items-center gap-1">
                  <MapPin size={13} /> Venue / Area *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Gulshan 2, Dhaka"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  className="input input-bordered w-full bg-slate-50 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Theme Color / Special Notes
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Ivory & sage palette, stage width 20ft..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="textarea textarea-bordered w-full bg-slate-50 text-sm"
              />
            </div>

            {/* Live Price Summary */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">
                  Estimated Total
                </p>
                <p className="text-xs text-slate-300">
                  {selectedAddons.length} add-on(s) · {serviceMode}
                </p>
              </div>
              <p data-testid="estimated-total" className="text-2xl font-black text-sky-300">
                ৳{totalQuote.toLocaleString()}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary w-full rounded-2xl text-base font-bold shadow-lg shadow-primary/25"
            >
              {submitting ? "Reserving..." : "Reserve Customized Package"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PackageDetails;
