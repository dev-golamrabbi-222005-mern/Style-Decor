import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAxiosPublic from "../../../hooks/useAxiosPublic";

const PopularPacks = () => {
  const axiosPublic = useAxiosPublic();
  const [packages, setPackages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    axiosPublic
      .get("/popular-packages")
      .then((res) => {
        if (active) setPackages(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setPackages([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [axiosPublic]);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6">
      <div className="text-center mb-16">
        <span className="text-sm uppercase tracking-[0.3em] text-[#577F84] font-bold">
          Trending
        </span>
        <h2 className="text-3xl md:text-4xl font-serif text-slate-900 mt-4 italic">
          Our Popular Packages
        </h2>
        <div className="w-24 h-1 bg-[#577F84] mx-auto mt-6 rounded-full"></div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-96 rounded-3xl bg-white/70 animate-pulse" />
          ))}
        </div>
      ) : packages.length === 0 ? (
        <div className="text-center py-12 bg-white/70 rounded-3xl border border-slate-100 text-slate-500">
          Curated packages are being updated. Explore all services or book a custom consultation.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
          {packages.map((pkg, index) => (
            <div
              key={pkg._id || index}
              className="group bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-2xl transition-all duration-500 flex flex-col"
            >
              <div className="relative overflow-hidden h-64">
                <img
                  src={pkg.image}
                  alt={pkg.package_name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-4 py-1 rounded-full shadow-sm">
                  <p className="text-[#577F84] font-bold text-sm">
                    ৳{Number(pkg.price || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="p-8 flex flex-col flex-grow">
                <h3 className="text-2xl font-semibold text-slate-800 group-hover:text-[#577F84] transition-colors duration-300">
                  {pkg.package_name}
                </h3>

                <p className="text-slate-500 text-sm mt-3 leading-relaxed line-clamp-2">
                  {pkg.description}
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {(pkg.features || []).slice(0, 3).map((f, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wider font-medium rounded-md border border-slate-100"
                    >
                      {f}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-6 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tighter">
                      EST. TIME
                    </span>
                    <span className="text-sm font-medium text-slate-700">
                      {pkg.delivery_time}
                    </span>
                  </div>

                  <Link
                    to={pkg._id ? `/package/${pkg._id}` : "/packages"}
                    className="text-sm font-bold text-[#577F84] hover:underline underline-offset-4 hover:text-primary"
                  >
                    Customize & Book →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-center mt-16">
        <Link to="/services">
          <button className="px-10 py-4 bg-primary text-white font-bold rounded-full hover:bg-[#46666a] transform hover:-translate-y-1 transition-all shadow-lg shadow-[#577F84]/20 uppercase tracking-widest text-xs">
            Explore All Services
          </button>
        </Link>
      </div>
    </div>
  );
};

export default PopularPacks;
