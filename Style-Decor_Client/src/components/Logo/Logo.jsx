import React from "react";
import logo from "../../assets/logo.png";

const Logo = () => {
  return (
    <div className="flex items-center gap-2">
      <img src={logo} className="w-22 rounded-lg" alt="Style Decor Logo" />
    </div>
  );
};

export default Logo;
