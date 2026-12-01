import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "./index.css";
import { router } from "./routes/Routes";
import AuthProvider from "./pages/Auth/Contexts/Auth-Context&Provider/AuthProvider";
import LoadingProvider from "./pages/Auth/Contexts/Loading-Context&Provider/LoadingProvider";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LoadingProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </AuthProvider>
    </LoadingProvider>
    <Toaster position="bottom-right" toastOptions={{ duration: 2500 }} />
  </StrictMode>
);
