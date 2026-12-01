import {
  Calendar,
  MapPin,
  CreditCard,
  Trash2,
  Edit3,
  Search,
  ArrowUpDown,
  Activity,
  Star,
  CheckCircle2,
  UserCheck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import React, { useState, useMemo } from "react";
import useAuth from "../../../hooks/useAuth";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import useDefineRole from "../../../hooks/useDefineRole";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import {
  BOOKING_TIMELINE_STAGES,
  formatBookingStatus,
  getStageIndex,
} from "../../../utils/bookingStages";

const MyBookings = () => {
  const { user, loading } = useAuth();
  const { isDemo } = useDefineRole();
  const axiosSecure = useAxiosSecure();
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [trackingBooking, setTrackingBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortConfig, setSortConfig] = useState({
    key: "bookingDate",
    direction: "asc",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const {
    data: bookings = [],
    refetch,
    isLoading,
  } = useQuery({
    queryKey: ["myBookings", user?.email],
    enabled: !loading && !!user?.email,
    queryFn: async () => {
      const res = await axiosSecure.get(
        `/bookings?email=${encodeURIComponent(user.email)}`
      );
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const filteredAndSortedBookings = useMemo(() => {
    let result = [...bookings];

    if (searchTerm) {
      result = result.filter(
        (bk) =>
          (bk.packageName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
          (bk.serviceName || "").toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus !== "all") {
      result = result.filter((bk) => bk.status === filterStatus);
    }

    result.sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      if (sortConfig.key === "price") {
        return sortConfig.direction === "asc" ? valA - valB : valB - valA;
      }
      return sortConfig.direction === "asc"
        ? new Date(valA) - new Date(valB)
        : new Date(valB) - new Date(valA);
    });

    return result;
  }, [bookings, searchTerm, filterStatus, sortConfig]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredAndSortedBookings.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const totalPages = Math.ceil(filteredAndSortedBookings.length / itemsPerPage);

  const requestSort = (key) => {
    const direction =
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  if (isLoading || loading)
    return (
      <div className="flex justify-center my-20">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );

  const handleBookingUpdate = async (id) => {
    if (isDemo) {
      toast.error("Read-only demo mode: bookings cannot be modified.");
      return;
    }
    const result = await Swal.fire({
      title: "Update Booking?",
      text: "Only date and location will be updated.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, update",
    });

    if (result.isConfirmed) {
      const updateData = {
        bookingDate: selectedBooking.bookingDate,
        location: selectedBooking.location,
      };
      const res = await axiosSecure.patch(`/bookings/${id}`, updateData);
      if (res.data.modifiedCount > 0) {
        refetch();
        Swal.fire("Updated!", "Booking updated successfully.", "success");
        setSelectedBooking(null);
      }
    }
  };

  const handleBookingDelete = async (id) => {
    if (isDemo) {
      toast.error("Read-only demo mode: bookings cannot be cancelled.");
      return;
    }
    const result = await Swal.fire({
      title: "Cancel Booking?",
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, cancel it!",
    });

    if (result.isConfirmed) {
      try {
        const res = await axiosSecure.patch(`/bookings/${id}`, {
          status: "cancelled",
        });
        if (res.data.modifiedCount) {
          refetch();
          Swal.fire("Cancelled!", "Booking cancelled successfully.", "success");
          setSelectedBooking(null);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Cannot cancel this booking.");
      }
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (isDemo) {
      toast.error("Read-only demo mode: submitting reviews is disabled.");
      return;
    }
    if (!reviewBooking) return;
    setSubmittingReview(true);
    try {
      await axiosSecure.post("/usersReviews", {
        bookingId: reviewBooking._id,
        ratings: rating,
        review: reviewText,
      });
      toast.success("Thank you! Your verified review is now live.");
      setReviewBooking(null);
      setReviewText("");
      setRating(5);
      refetch();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "completed":
      case "paymentDone":
      case "decorator-assigned":
        return "badge-success text-white";
      case "pendingToPay":
      case "pending-approval":
        return "badge-warning text-white";
      case "cancelled":
        return "badge-error text-white";
      default:
        return "badge-info text-white";
    }
  };

  const activeStageIndex = trackingBooking
    ? getStageIndex(trackingBooking.status)
    : -1;

  return (
    <div className="pb-10">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-xl text-primary">
            <Calendar size={24} />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase">
              Total Bookings
            </p>
            <p className="text-xl font-black">{bookings.length}</p>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 bg-white p-4 rounded-2xl shadow-sm border border-slate-50">
        <div className="relative flex-1">
          <Search className="z-10 top-2.5 left-2.5 absolute text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Search by package name..."
            className="input input-bordered pl-10 w-full bg-slate-50 border-none focus:ring-2 focus:ring-primary/20"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <select
          className="select select-bordered bg-slate-50 border-none"
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="all">All Status</option>
          <option value="pendingToPay">Pending To Pay</option>
          <option value="paymentDone">Payment Done</option>
          <option value="pending-approval">Pending Decorator</option>
          <option value="decorator-assigned">Decorator Assigned</option>
          <option value="planning-phase">Planning Phase</option>
          <option value="materials-prepared">Materials Prepared</option>
          <option value="on-the-way">On The Way</option>
          <option value="setup-in-progress">Setup In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <div className="flex gap-2">
          <button
            onClick={() => requestSort("price")}
            className={`btn btn-sm ${
              sortConfig.key === "price"
                ? "btn-primary"
                : "btn-ghost bg-slate-50 text-black"
            }`}
          >
            Price <ArrowUpDown size={14} />
          </button>
          <button
            onClick={() => requestSort("bookingDate")}
            className={`btn btn-sm ${
              sortConfig.key === "bookingDate"
                ? "btn-primary"
                : "btn-ghost bg-slate-50 text-black"
            }`}
          >
            Date <ArrowUpDown size={14} />
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full">
            <thead className="bg-slate-50/50 text-slate-500 uppercase text-[10px] font-black tracking-widest">
              <tr>
                <th className="py-5 pl-8">Package & Service</th>
                <th>Details</th>
                <th className="text-center">Status</th>
                <th className="text-center">Payment</th>
                <th className="pr-8 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-slate-600">
              {currentItems.map((bk) => (
                <tr key={bk._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-5 pl-8">
                    <div className="flex items-center gap-4">
                      <div className="hidden sm:flex w-10 h-10 rounded-xl bg-primary/10 items-center justify-center text-primary font-bold">
                        {(bk.packageName || "S").charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 leading-tight">
                          {bk.packageName}
                        </p>
                        <p className="text-[10px] uppercase font-bold text-slate-400">
                          {bk.serviceName}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <Calendar size={12} /> {bk.bookingDate}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <MapPin size={12} /> {bk.location}
                      </div>
                    </div>
                  </td>

                  <td className="text-center">
                    <span
                      className={`badge capitalize badge-sm font-bold p-3 border-none ${getStatusBadge(
                        bk.status
                      )}`}
                    >
                      {formatBookingStatus(bk.status)}
                    </span>
                  </td>

                  <td className="text-center">
                    <div className="flex flex-col items-center">
                      <span className="text-sm font-bold text-slate-800">
                        ৳{Number(bk.price || 0).toLocaleString()}
                      </span>
                      {bk.paymentStatus === "Paid" ? (
                        <span className="text-[9px] text-green-500 font-black uppercase tracking-tighter">
                          Verified
                        </span>
                      ) : (
                        <span className="text-[9px] text-red-400 font-black uppercase tracking-tighter italic">
                          Pending
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="pr-8 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => setTrackingBooking(bk)}
                        className="btn tooltip btn-ghost btn-sm text-indigo-600 hover:bg-indigo-50"
                        data-tip="Live Project Timeline"
                      >
                        <Activity size={16} />
                      </button>

                      {bk.status === "completed" && !bk.reviewed && (
                        <button
                          onClick={() => setReviewBooking(bk)}
                          className="btn tooltip btn-ghost btn-sm text-amber-500 hover:bg-amber-50"
                          data-tip="Rate & Review"
                        >
                          <Star size={16} />
                        </button>
                      )}

                      {bk.status !== "cancelled" && bk.paymentStatus !== "Paid" && (
                        <button
                          className="btn tooltip btn-ghost btn-sm text-primary hover:bg-primary/10"
                          data-tip="Update Booking"
                          onClick={() => setSelectedBooking(bk)}
                        >
                          <Edit3 size={16} />
                        </button>
                      )}

                      {bk.status !== "cancelled" && bk.paymentStatus !== "Paid" && (
                        <Link
                          to={`/dashboard/payment-checkout/${bk._id}`}
                          className="btn tooltip btn-ghost btn-sm text-green-500 hover:bg-green-50"
                          data-tip="Proceed to Pay"
                        >
                          <CreditCard size={16} />
                        </Link>
                      )}

                      <button
                        onClick={() => handleBookingDelete(bk._id)}
                        disabled={
                          bk.status === "cancelled" || bk.paymentStatus === "Paid"
                        }
                        className="btn tooltip btn-ghost btn-sm text-red-400 hover:bg-red-50 disabled:opacity-30"
                        data-tip="Cancel Booking"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredAndSortedBookings.length > 0 && (
          <div className="p-6 flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-50/30">
            <p className="text-sm text-slate-500 font-medium">
              Showing {indexOfFirstItem + 1} to{" "}
              {Math.min(indexOfLastItem, filteredAndSortedBookings.length)} of{" "}
              {filteredAndSortedBookings.length} entries
            </p>
            <div className="join">
              <button
                className="join-item btn btn-sm bg-gray-300 text-black text-lg"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                «
              </button>
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  className={`join-item btn btn-sm ${
                    currentPage === i + 1 ? "btn-primary" : "bg-white"
                  }`}
                  onClick={() => setCurrentPage(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
              <button
                className="join-item btn btn-sm bg-gray-300 text-black text-lg"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                »
              </button>
            </div>
          </div>
        )}

        {filteredAndSortedBookings.length === 0 && (
          <div className="p-20 text-center text-slate-400 italic">
            No bookings match your search.
          </div>
        )}
      </div>

      {/* Live Project Timeline Modal */}
      {trackingBooking && (
        <div className="modal modal-open backdrop-blur-sm">
          <div className="modal-box max-w-3xl rounded-3xl bg-white p-8">
            <div className="flex justify-between items-start border-b pb-4 mb-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                  Real-Time Tracker
                </span>
                <h3 className="text-2xl font-bold text-slate-900">
                  {trackingBooking.packageName}
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-1">
                  Tracking ID: {trackingBooking.trackingId || "Pending Payment"}
                </p>
              </div>
              <button
                onClick={() => setTrackingBooking(null)}
                className="btn btn-sm btn-circle btn-ghost"
              >
                ✕
              </button>
            </div>

            {trackingBooking.decoratorName && (
              <div className="mb-6 p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center gap-3">
                <UserCheck className="text-indigo-600" size={20} />
                <div>
                  <p className="text-xs font-bold text-indigo-900">
                    Assigned Decorator: {trackingBooking.decoratorName}
                  </p>
                  <p className="text-[11px] text-indigo-600">
                    {trackingBooking.decoratorEmail}
                  </p>
                </div>
              </div>
            )}

            {trackingBooking.status === "cancelled" ? (
              <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-center font-semibold">
                This booking was cancelled.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {BOOKING_TIMELINE_STAGES.map((stage, idx) => {
                  const done = activeStageIndex >= idx;
                  const current = activeStageIndex === idx;
                  return (
                    <div
                      key={stage.key}
                      className={`p-3.5 rounded-2xl border transition ${
                        current
                          ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                          : done
                            ? "border-green-200 bg-green-50"
                            : "border-slate-100 bg-slate-50 opacity-55"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-black uppercase text-slate-400">
                          Step {idx + 1}
                        </span>
                        {done && (
                          <CheckCircle2
                            size={15}
                            className={current ? "text-primary" : "text-green-600"}
                          />
                        )}
                      </div>
                      <p className="font-bold text-sm text-slate-800">{stage.label}</p>
                      <p className="text-[11px] text-slate-500">{stage.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="modal-action">
              <button
                onClick={() => setTrackingBooking(null)}
                className="btn btn-primary rounded-xl"
              >
                Close Tracker
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verified Review Modal */}
      {reviewBooking && (
        <div className="modal modal-open backdrop-blur-sm">
          <div className="modal-box max-w-lg rounded-3xl bg-white p-8">
            <h3 className="text-2xl font-bold text-slate-900 mb-1">
              Share Your Experience
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              Reviewing: {reviewBooking.packageName}
            </p>

            <form onSubmit={handleReviewSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-2">
                  Rating
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-amber-50"
                    >
                      <Star
                        size={24}
                        className={
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-2">
                  Your Review
                </label>
                <textarea
                  rows={4}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="How did our team transform your space?"
                  minLength={5}
                  required
                  className="textarea textarea-bordered w-full bg-slate-50"
                />
              </div>

              <div className="modal-action">
                <button
                  type="button"
                  onClick={() => setReviewBooking(null)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn btn-primary rounded-xl"
                >
                  {submittingReview ? "Publishing..." : "Publish Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Booking Modal */}
      {selectedBooking && (
        <div className="modal modal-open backdrop-blur-sm">
          <div className="modal-box bg-white rounded-3xl">
            <h3 className="font-bold text-xl border-b pb-2 mb-4 text-primary">
              Update Booking
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBookingUpdate(selectedBooking._id);
              }}
              className="space-y-3"
            >
              <p>
                <strong>Package:</strong> {selectedBooking.packageName}
              </p>
              <p>
                <strong>Service:</strong> {selectedBooking.serviceName}
              </p>
              <p>
                <strong>Price:</strong>{" "}
                <span className="text-blue-600">
                  ৳{Number(selectedBooking.price || 0).toLocaleString()}
                </span>
              </p>

              <div>
                <label className="label font-semibold">Booking Date</label>
                <input
                  type="date"
                  className="input input-bordered bg-slate-50 w-full"
                  value={selectedBooking.bookingDate || ""}
                  onChange={(e) =>
                    setSelectedBooking({
                      ...selectedBooking,
                      bookingDate: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div>
                <label className="label font-semibold">Location</label>
                <input
                  type="text"
                  className="input input-bordered bg-slate-50 w-full"
                  value={selectedBooking.location || ""}
                  onChange={(e) =>
                    setSelectedBooking({
                      ...selectedBooking,
                      location: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="modal-action">
                <button type="submit" className="btn btn-primary">
                  Update Booking
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookings;
