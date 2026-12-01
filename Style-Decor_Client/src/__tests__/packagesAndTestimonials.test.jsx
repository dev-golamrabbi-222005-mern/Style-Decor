import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Packages from "../pages/Packages/Packages";
import Testimonials from "../pages/HOME/Testimonials/Testimonials";

const mockGet = vi.fn();
const mockStopLoading = vi.fn();

vi.mock("../hooks/useAxiosPublic", () => ({
  default: () => ({ get: mockGet }),
}));
vi.mock("../hooks/useAxiosSecure", () => ({
  default: () => ({ get: mockGet, post: vi.fn() }),
}));
vi.mock("../hooks/useLoading", () => ({
  default: () => ({ startLoading: vi.fn(), stopLoading: mockStopLoading }),
}));
vi.mock("../hooks/useAuth", () => ({
  default: () => ({ user: null, loading: false }),
}));

describe("Packages and Testimonials Resilience", () => {
  it("Packages loads all packages cleanly when ?service param is omitted", async () => {
    mockGet.mockResolvedValue({ data: [] });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/packages"]}>
          <Packages />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledWith("/packages");
    });
  });

  it("Testimonials renders graceful empty state when API returns []", async () => {
    mockGet.mockResolvedValue({ data: [] });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <Testimonials />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Client Stories/i)).toBeInTheDocument();
    });
  });
});
