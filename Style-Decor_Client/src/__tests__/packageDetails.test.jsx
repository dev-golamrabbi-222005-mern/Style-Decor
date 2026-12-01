import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PackageDetails from "../pages/Packages/PackageDetails";

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock("../hooks/useAxiosPublic", () => ({
  default: () => ({ get: mockGet }),
}));
vi.mock("../hooks/useAxiosSecure", () => ({
  default: () => ({ post: mockPost }),
}));
vi.mock("../hooks/useAuth", () => ({
  default: () => ({ user: { email: "client@test.com", displayName: "Client" }, loading: false }),
}));

describe("Interactive Package Details Configurator", () => {
  it("updates total quote dynamically when selecting guest tier and add-ons", async () => {
    mockGet.mockResolvedValue({
      data: {
        _id: "pkg123",
        package_name: "Royal Orchid Stage",
        parent_service: "Wedding Stage",
        price: 100000,
        delivery_time: "48 Hours",
        description: "Grand wedding setup",
        features: ["Stage", "Lighting"],
        image: "https://example.com/img.jpg",
      },
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/package/pkg123"]}>
          <Routes>
            <Route path="/package/:id" element={<PackageDetails />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Royal Orchid Stage")).toBeInTheDocument();
    });

    expect(screen.getByTestId("estimated-total")).toHaveTextContent("৳100,000");

    fireEvent.click(screen.getByText("Standard (50–150 Guests)"));
    expect(screen.getByTestId("estimated-total")).toHaveTextContent("৳115,000");

    fireEvent.click(screen.getByText("Floral Entrance Arch"));
    expect(screen.getByTestId("estimated-total")).toHaveTextContent("৳123,500");
  });
});
