import React from "react";

const PageFallback = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
    <span className="loading loading-spinner loading-lg text-primary" />
    <p className="text-sm text-slate-500 font-medium">Loading experience...</p>
  </div>
);

export default PageFallback;
