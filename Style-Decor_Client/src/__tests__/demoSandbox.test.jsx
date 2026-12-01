import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import LoginPage from "../pages/Auth/Auth-Pages/LoginPage";
import UsersManagement from "../pages/Dashboard/Users-Management/UsersManagement";

vi.mock("../hooks/useAuth", () => ({
  default: () => ({
    user: { email: "demoAdmin.styledecor@gmail.com", displayName: "Demo Admin" },
    signInUser: vi.fn(),
    loading: false,
  }),
}));

vi.mock("../hooks/useLoading", () => ({
  default: () => ({ startLoading: vi.fn(), stopLoading: vi.fn() }),
}));

vi.mock("../hooks/useDefineRole", () => ({
  default: () => ({ role: "admin", isDemo: true, isLoading: false, loading: false }),
}));

vi.mock("../hooks/useAxiosSecure", () => ({
  default: () => ({
    get: vi.fn().mockResolvedValue({
      data: [
        {
          _id: "u1",
          email: "client@example.com",
          displayName: "Client One",
          role: "user",
          status: "active",
        },
      ],
    }),
  }),
}));

describe("3-Role Demo Sandbox UI", () => {
  it("renders all 3 demo role buttons on LoginPage", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /Demo Client/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Demo Decorator/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Demo Admin/i })).toBeInTheDocument();
  });

  it("disables admin mutation buttons in UsersManagement when isDemo is true", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <UsersManagement />
      </QueryClientProvider>
    );

    const promoteBtn = await screen.findByLabelText("Promote to Admin");
    const deleteBtn = screen.getByLabelText("Remove User");
    expect(promoteBtn).toBeDisabled();
    expect(deleteBtn).toBeDisabled();
    expect(screen.getByText(/Read-Only Sandbox/i)).toBeInTheDocument();
  });
});
