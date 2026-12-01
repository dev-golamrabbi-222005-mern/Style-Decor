import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import useAxiosPublic from "../../hooks/useAxiosPublic";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import useAuth from "../../hooks/useAuth";
import useDefineRole from "../../hooks/useDefineRole";
import Swal from "sweetalert2";
import toast from "react-hot-toast";

const Packages = () => {
  const [searchParams] = useSearchParams();
  const serviceName = searchParams.get("service");
  const [packages, setPackages] = useState([]);
  const [serviceInfo, setServiceInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedPackage, setSelectedPackage] = useState(null);
  const { user } = useAuth();
  const { isDemo } = useDefineRole();
  const axiosPublic = useAxiosPublic();
  const axiosSecure = useAxiosSecure();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPrice, setFilterPrice] = useState("all");
  const [sortOption, setSortOption] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setIsLoading(true);
      try {
        const pkgUrl = serviceName
          ? `/packages?service=${encodeURIComponent(serviceName)}`
          : "/packages";
        const [pkgRes, svcRes] = await Promise.all([
          axiosPublic.get(pkgUrl),
          serviceName ? axiosPublic.get("/services") : Promise.resolve({ data: [] }),
        ]);
        if (!active) return;
        setPackages(Array.isArray(pkgRes.data) ? pkgRes.data : []);
        if (serviceName) {
          const singleService = (svcRes.data || []).find(
            (s) => s.service_name === serviceName
          );
          setServiceInfo(singleService || null);
        } else {
          setServiceInfo(null);
        }
      } catch {
        if (active) {
          toast.error("Could not load packages. Please try again.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [serviceName, axiosPublic]);

  const handleBookingClick = (pkg) => {
    if (!user?.email) {
      toast.error("Please login to book this package.");
      navigate("/auth/login", { state: location.pathname + location.search });
      return;
    }
    if (isDemo) {
      toast.error("Read-only demo mode: sign up for a personal account to place bookings.");
      return;
    }
    setSelectedPackage(pkg);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const bookingDate = form.date.value;
    const eventLocation = form.location.value;

    const bookingData = {
      packageId: selectedPackage?._id,
      userName: user?.displayName || "Client",
      serviceName: serviceInfo?.service_name || selectedPackage?.parent_service || "Event Decor",
      packageName: selectedPackage?.package_name,
      price: selectedPackage?.price,
      bookingDate,
      location: eventLocation,
      serviceMode: "on-site",
    };

    try {
      const res = await axiosSecure.post("/bookings", bookingData);
      if (res.data.insertedId) {
        Swal.fire({
          icon: "success",
          title: "Booking Placed!",
          text: "Redirecting to your dashboard for payment.",
          showConfirmButton: false,
          timer: 1800,
        });
        setSelectedPackage(null);
        navigate("/dashboard/my-bookings");
      }
    } catch {
      Swal.fire("Error", "Unable to place booking. Try again.", "error");
    }
  };

  const filteredPackages = packages
    .filter((pkg) =>
      (pkg.package_name || "").toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter((pkg) => {
      if (filterPrice === "low") return pkg.price < 50000;
      if (filterPrice === "mid") return pkg.price >= 50000 && pkg.price <= 100000;
      if (filterPrice === "high") return pkg.price > 100000;
      return true;
    })
    .sort((a, b) => {
      if (sortOption === "priceLow") return a.price - b.price;
      if (sortOption === "priceHigh") return b.price - a.price;
      return 0;
    });

  const totalPages = Math.ceil(filteredPackages.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPackages = filteredPackages.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 min-h-screen">
      <title>Style Decor | Packages</title>

      {serviceInfo && (
        <div className="relative overflow-hidden rounded-3xl mb-16 bg-white/70 border border-slate-100 shadow-sm">
          <div className="flex flex-col lg:flex-row items-center">
            <div className="lg:w-1/2 w-full h-[360px]">
              <img
                src={serviceInfo.image}
                alt={serviceInfo.service_name}
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
            <div className="lg:w-1/2 w-full p-8 md:p-12 space-y-6">
              <div className="badge badge-primary badge-outline px-4 py-3 uppercase tracking-widest text-xs font-bold">
                Premium Decor
              </div>
              <h1 className="text-4xl md:text-5xl font-serif italic tracking-tight">
                {serviceInfo.service_name}
              </h1>
              <p className="text-lg opacity-80 leading-relaxed max-w-lg">
                {serviceInfo.description}
              </p>
              <div className="flex items-center gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-slate-50">
                  <p className="uppercase opacity-50 font-bold text-xs">Base Pricing</p>
                  <p className="text-3xl font-bold text-primary">
                    ৳{serviceInfo.cost}{" "}
                    <span className="text-lg font-normal opacity-70">
                      /{serviceInfo.unit}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-4 mb-12 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3 flex-grow">
          <select
            aria-label="Filter by price"
            className="bg-white/80 py-3.5 px-6 rounded-2xl border border-slate-200 shadow-sm"
            value={filterPrice}
            onChange={(e) => {
              setFilterPrice(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">All Prices</option>
            <option value="low">Budget (Below 50k)</option>
            <option value="mid">Standard (50k – 100k)</option>
            <option value="high">Luxury (Above 100k)</option>
          </select>

          <select
            aria-label="Sort packages"
            className="bg-white/80 py-3.5 px-6 rounded-2xl border border-slate-200 shadow-sm"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
          >
            <option value="default">Sort: Recommended</option>
            <option value="priceLow">Price: Low to High</option>
            <option value="priceHigh">Price: High to Low</option>
          </select>
        </div>

        <div className="relative w-full md:w-96">
          <input
            type="text"
            placeholder="Search premium packages..."
            className="bg-white/80 py-3.5 px-6 rounded-2xl border border-slate-200 shadow-sm w-full pr-10"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
          <span className="absolute right-4 top-3.5 opacity-40">🔍</span>
        </div>
      </div>

      {/* Packages Grid */}
      <div className="text-center mb-10">
        <h2 className="text-3xl md:text-4xl font-serif italic mb-2">
          {serviceName ? `${serviceName} Packages` : "Curated Experience Packages"}
        </h2>
        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 rounded-3xl bg-white/70 border border-slate-100 animate-pulse"
            />
          ))}
        </div>
      ) : paginatedPackages.length === 0 ? (
        <div className="text-center py-20 bg-white/60 rounded-3xl border border-slate-100">
          <p className="text-slate-500 text-lg font-medium">
            No packages match your current filters.
          </p>
          {serviceName && (
            <Link to="/packages" className="btn btn-primary btn-sm mt-4 rounded-xl">
              View All Packages
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {paginatedPackages.map((pkg, index) => (
            <div
              key={pkg._id || index}
              className="group bg-white flex flex-col rounded-3xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={pkg.image}
                  alt={pkg.package_name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute top-3 right-3 badge badge-secondary shadow-xl text-base border-none text-white py-3.5 px-4 font-bold">
                  ৳{Number(pkg.price || 0).toLocaleString()}
                </div>
              </div>

              <div className="p-6 flex flex-col flex-grow space-y-4">
                <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                  {pkg.package_name}
                </h3>
                <p className="text-sm text-slate-600 line-clamp-2">{pkg.description}</p>

                <div className="bg-slate-50 rounded-xl p-4 flex-grow">
                  <p className="text-xs font-bold uppercase opacity-40 mb-2">
                    Inclusions
                  </p>
                  <ul className="text-sm space-y-1">
                    {(pkg.features || []).slice(0, 4).map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-primary">✦</span> {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-4 gap-2">
                  <div className="text-xs">
                    <p className="opacity-50 uppercase font-bold">Timeline</p>
                    <p className="font-semibold">{pkg.delivery_time}</p>
                  </div>
                  <div className="flex gap-2">
                    {pkg._id && (
                      <Link
                        to={`/package/${pkg._id}`}
                        className="btn btn-outline btn-sm rounded-xl"
                      >
                        Customize
                      </Link>
                    )}
                    <button
                      onClick={() => handleBookingClick(pkg)}
                      className="btn btn-primary btn-sm rounded-xl border-none shadow-md shadow-primary/20"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center mt-16 join">
          {[...Array(totalPages).keys()].map((num) => (
            <button
              key={num}
              onClick={() => {
                setCurrentPage(num + 1);
                window.scrollTo({ top: 300, behavior: "smooth" });
              }}
              className={`join-item btn btn-md ${
                currentPage === num + 1 ? "btn-primary px-8" : "btn-ghost"
              }`}
            >
              {num + 1}
            </button>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      {selectedPackage && (
        <div className="modal modal-open backdrop-blur-sm">
          <div className="bg-slate-900 max-w-2xl w-full rounded-3xl p-0 overflow-hidden shadow-2xl border border-slate-700 mx-4">
            <div className="bg-primary p-6 text-white">
              <h3 className="font-black text-2xl uppercase tracking-tight italic">
                Secure Your Event
              </h3>
              <p className="opacity-80 text-sm">
                Review your selection and provide venue details
              </p>
            </div>

            <form onSubmit={handleBookingSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-slate-400 ml-1">
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={user?.displayName || ""}
                    readOnly
                    className="input input-bordered bg-slate-800 text-white w-full font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-slate-400 ml-1">
                    Email Address
                  </label>
                  <input
                    type="text"
                    value={user?.email || ""}
                    readOnly
                    className="input input-bordered bg-slate-800 text-white w-full opacity-70"
                  />
                </div>
              </div>

              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex justify-between items-center">
                <div>
                  <p className="text-[10px] font-black uppercase text-sky-300">
                    Service Selection
                  </p>
                  <p className="font-bold text-white text-lg">
                    {serviceInfo?.service_name || selectedPackage.parent_service} —{" "}
                    {selectedPackage.package_name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black uppercase text-sky-300">
                    Investment
                  </p>
                  <p className="font-black text-xl text-sky-300">
                    ৳{Number(selectedPackage.price || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="form-control">
                  <label className="label font-bold text-xs uppercase text-slate-300">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    name="date"
                    min={new Date().toISOString().split("T")[0]}
                    required
                    className="input input-bordered focus:border-primary bg-slate-800 text-white border-2"
                  />
                </div>
                <div className="form-control">
                  <label className="label font-bold text-xs uppercase text-slate-300">
                    Venue Location *
                  </label>
                  <input
                    name="location"
                    placeholder="e.g. Grand Ballroom, Dhaka"
                    required
                    className="input bg-slate-800 text-white input-bordered focus:border-primary border-2"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedPackage(null)}
                  className="btn btn-ghost text-slate-300 flex-1 rounded-xl border border-slate-700"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-[2] rounded-xl shadow-xl shadow-primary/30"
                >
                  Confirm Reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Packages;
