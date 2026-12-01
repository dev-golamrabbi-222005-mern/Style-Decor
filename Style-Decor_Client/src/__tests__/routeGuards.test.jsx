import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PrivateRoute from "../routes/PrivateRoute";
import UserRoute from "../routes/userRoute";

vi.mock("../hooks/useAuth", () => ({
  default: vi.fn(),
}));
vi.mock("../hooks/useLoading", () => ({
  default: () => ({ startLoading: vi.fn(), stopLoading: vi.fn() }),
}));
vi.mock("../hooks/useDefineRole", () => ({
  default: vi.fn(),
}));

import useAuth from "../hooks/useAuth";
import useDefineRole from "../hooks/useDefineRole";

describe("Route Guards Security", () => {
  it("PrivateRoute redirects unauthenticated users to /auth/login", () => {
    useAuth.mockReturnValue({ user: null, loading: false });

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <div>Protected Dashboard</div>
              </PrivateRoute>
            }
          />
          <Route path="/auth/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Login Screen")).toBeInTheDocument();
    expect(screen.queryByText("Protected Dashboard")).not.toBeInTheDocument();
  });

  it("UserRoute blocks unauthenticated users even if default role is user", () => {
    useAuth.mockReturnValue({ user: null, loading: false });
    useDefineRole.mockReturnValue({ role: "user", isLoading: false, loading: false });

    render(
      <MemoryRouter initialEntries={["/dashboard/my-bookings"]}>
        <Routes>
          <Route
            path="/dashboard/my-bookings"
            element={
              <UserRoute>
                <div>Bookings Table</div>
              </UserRoute>
            }
          />
          <Route path="/auth/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Login Screen")).toBeInTheDocument();
    expect(screen.queryByText("Bookings Table")).not.toBeInTheDocument();
  });
});
