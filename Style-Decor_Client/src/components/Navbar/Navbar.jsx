import React from "react";
import { Link, NavLink } from "react-router-dom";
import Logo from "../Logo/Logo";
import useAuth from "../../hooks/useAuth";
import toast from "react-hot-toast";

const getLinkStyle = ({ isActive }) => ({
  color: isActive ? "#2563eb" : "#000000",
  borderBottom: isActive ? "2px solid #2563eb" : "none",
  paddingBottom: "2px",
  fontSize: "15px",
  fontWeight: "600",
});

const Navbar = () => {
  const { user, logOutUser } = useAuth();

  const handleLogOut = async () => {
    try {
      await logOutUser();
      toast.success("You have logged out successfully.");
    } catch {
      toast.error("Failed to sign out. Please try again.");
    }
  };

  const links = (
    <>
      <li>
        <NavLink to="/" style={getLinkStyle}>
          Home
        </NavLink>
      </li>
      <li>
        <NavLink to="/services" style={getLinkStyle}>
          Services
        </NavLink>
      </li>
      <li>
        <NavLink to="/packages" style={getLinkStyle}>
          Packages
        </NavLink>
      </li>
      <li>
        <NavLink to="/coverage" style={getLinkStyle}>
          Coverage
        </NavLink>
      </li>
      <li>
        <NavLink to="/about" style={getLinkStyle}>
          About
        </NavLink>
      </li>
      <li>
        <NavLink to="/contact" style={getLinkStyle}>
          Contact
        </NavLink>
      </li>
      {user && (
        <li>
          <NavLink to="/dashboard" style={getLinkStyle}>
            Dashboard
          </NavLink>
        </li>
      )}
    </>
  );

  return (
    <div className="sticky bg-[#FCFAE0]/95 backdrop-blur-md top-0 z-50 border-b border-amber-200/50">
      <div className="navbar max-w-7xl mx-auto px-4 md:px-6">
        <div className="navbar-start">
          <div className="dropdown">
            <label tabIndex={0} className="btn btn-ghost lg:hidden">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-black"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h8m-8 6h16"
                />
              </svg>
            </label>
            <ul className="menu menu-sm dropdown-content bg-white text-black rounded-box z-50 mt-3 w-52 p-2 shadow">
              {links}
            </ul>
          </div>
          <Link to="/">
            <Logo />
          </Link>
        </div>

        <div className="navbar-center hidden lg:flex">
          <ul className="menu menu-horizontal px-1 gap-8 text-black">{links}</ul>
        </div>

        <div className="navbar-end gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <Link
                to="/dashboard/my-profile"
                className="hidden sm:flex items-center gap-2 bg-white/80 px-3 py-1.5 rounded-full border border-slate-200 hover:border-primary transition"
              >
                <img
                  src={user.photoURL || "https://i.ibb.co/5GzXkwq/user.png"}
                  alt={user.displayName || "Profile"}
                  className="w-6 h-6 rounded-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "https://i.ibb.co/5GzXkwq/user.png";
                  }}
                />
                <span className="text-xs font-semibold text-slate-700 max-w-[100px] truncate">
                  {user.displayName || "Account"}
                </span>
              </Link>
              <button
                onClick={handleLogOut}
                className="btn btn-sm md:btn-md bg-primary text-white rounded-xl border-none"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link to="/auth/login">
              <button className="btn btn-sm md:btn-md bg-primary text-white rounded-xl border-none">
                Sign In
              </button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Navbar;
