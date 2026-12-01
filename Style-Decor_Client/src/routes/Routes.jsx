import React, { Suspense, lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import RootLayout from "../Layouts/RootLayout";
import AuthLayout from "../Layouts/AuthLayout";
import DashboardLayout from "../Layouts/DashboardLayout";
import ErrorPage from "../pages/Error/ErrorPage";
import PrivateRoute from "./PrivateRoute";
import AdminRoute from "./AdminRoute";
import DecoratorRoute from "./DecoratorRoute";
import UserRoute from "./userRoute";
import PageFallback from "../components/PageFallback";

const Home = lazy(() => import("../pages/HOME/Home/Home"));
const Services = lazy(() => import("../pages/Services/Services"));
const Packages = lazy(() => import("../pages/Packages/Packages"));
const PackageDetails = lazy(() => import("../pages/Packages/PackageDetails"));
const Consultation = lazy(() => import("../pages/Consultation/Consultation"));
const Coverage = lazy(() => import("../pages/Coverage/Coverage"));
const About = lazy(() => import("../pages/About/About"));
const Contact = lazy(() => import("../pages/Contact/Contact"));

const LoginPage = lazy(() => import("../pages/Auth/Auth-Pages/LoginPage"));
const RegistrationPage = lazy(() => import("../pages/Auth/Auth-Pages/RegistrationPage"));
const PassRecoverPage = lazy(() => import("../pages/Auth/Auth-Pages/PassRecoverPage"));

const Dashboard = lazy(() => import("../pages/Dashboard/Dashboard"));
const MyProfile = lazy(() => import("../pages/Dashboard/My-Profile/MyProfile"));
const UpdateProfile = lazy(() => import("../pages/Dashboard/My-Profile/UpdateProfile"));
const MyBookings = lazy(() => import("../pages/Dashboard/My-Bookings/MyBookings"));
const PaymentHistory = lazy(() => import("../pages/Dashboard/Payment-History/PaymentHistory"));
const PaymentPage = lazy(() => import("../pages/Dashboard/Payment Page/PaymentPage"));
const PaymentSuccess = lazy(() => import("../pages/Dashboard/Payment Page/PaymentSuccess"));
const PaymentFailure = lazy(() => import("../pages/Dashboard/Payment Page/PaymentFailure"));

const UsersManagement = lazy(() => import("../pages/Dashboard/Users-Management/UsersManagement"));
const DecoratorManagement = lazy(() =>
  import("../pages/Dashboard/Decorator-Management/DecoratorManagement")
);
const AssignDecorator = lazy(() => import("../pages/Dashboard/Assign-Decorator/AssignDecorator"));
const RevenueMonitor = lazy(() => import("../pages/Dashboard/Revenue-Monitor/RevenueMonitor"));

const AssignedProject = lazy(() => import("../pages/Dashboard/Assigned-Project/AssignedProject"));
const UpdateStatus = lazy(() => import("../pages/Dashboard/Update-Project-Status/UpdateStatus"));
const EarningsSummary = lazy(() => import("../pages/Dashboard/Earnings-Summary/EarningsSummary"));

const withSuspense = (element) => (
  <Suspense fallback={<PageFallback />}>{element}</Suspense>
);

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: withSuspense(<Home />) },
      { path: "services", element: withSuspense(<Services />) },
      { path: "packages", element: withSuspense(<Packages />) },
      { path: "package/:id", element: withSuspense(<PackageDetails />) },
      { path: "consultation", element: withSuspense(<Consultation />) },
      {
        path: "coverage",
        element: withSuspense(<Coverage />),
        loader: async () => {
          const response = await fetch("/warehouses.json");
          return response.json();
        },
      },
      { path: "about", element: withSuspense(<About />) },
      { path: "contact", element: withSuspense(<Contact />) },
    ],
  },
  {
    path: "/",
    element: <AuthLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: "auth/login", element: withSuspense(<LoginPage />) },
      { path: "auth/register", element: withSuspense(<RegistrationPage />) },
      { path: "auth/recover-password", element: withSuspense(<PassRecoverPage />) },
    ],
  },
  {
    path: "/dashboard",
    element: (
      <PrivateRoute>
        <DashboardLayout />
      </PrivateRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: withSuspense(<Dashboard />) },
      { path: "my-profile", element: withSuspense(<MyProfile />) },
      {
        path: "update-profile",
        element: withSuspense(<UpdateProfile />),
      },
      {
        path: "my-bookings",
        element: <UserRoute>{withSuspense(<MyBookings />)}</UserRoute>,
      },
      {
        path: "payment-history",
        element: <UserRoute>{withSuspense(<PaymentHistory />)}</UserRoute>,
      },
      {
        path: "payment-checkout/:bookingId",
        element: <UserRoute>{withSuspense(<PaymentPage />)}</UserRoute>,
      },
      {
        path: "payment-success",
        element: <UserRoute>{withSuspense(<PaymentSuccess />)}</UserRoute>,
      },
      {
        path: "payment-cancelled",
        element: <UserRoute>{withSuspense(<PaymentFailure />)}</UserRoute>,
      },
      {
        path: "users-management-system",
        element: <AdminRoute>{withSuspense(<UsersManagement />)}</AdminRoute>,
      },
      {
        path: "decorators-management-system",
        element: <AdminRoute>{withSuspense(<DecoratorManagement />)}</AdminRoute>,
      },
      {
        path: "assign-decorators",
        element: <AdminRoute>{withSuspense(<AssignDecorator />)}</AdminRoute>,
      },
      {
        path: "revenue-monitor",
        element: <AdminRoute>{withSuspense(<RevenueMonitor />)}</AdminRoute>,
      },
      {
        path: "my-assigned-projects",
        element: <DecoratorRoute>{withSuspense(<AssignedProject />)}</DecoratorRoute>,
      },
      {
        path: "update-project-status",
        element: <DecoratorRoute>{withSuspense(<UpdateStatus />)}</DecoratorRoute>,
      },
      {
        path: "earnings-summary",
        element: <DecoratorRoute>{withSuspense(<EarningsSummary />)}</DecoratorRoute>,
      },
    ],
  },
]);
