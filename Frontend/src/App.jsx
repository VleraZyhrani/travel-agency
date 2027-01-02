import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import CatalogPage from "./pages/CatalogPage";
import Packages from "./pages/Packages";
import PackageDetails from "./pages/PackageDetails";
import Hotels from "./pages/Hotels";
import HotelDetails from "./pages/HotelDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ClientDashboard from "./pages/ClientDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Profile from "./pages/Profile";

import "./styles/auth.css";
import "./styles/dashboard.css";
import "./styles/profile.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>

          {/* Public Routes */}

          <Route index element={<Home />} />

          <Route
            path="/destinations"
            element={<CatalogPage type="destinations" />}
          />

          <Route
            path="/packages"
            element={<Packages />}
          />

          <Route
            path="/packages/:id"
            element={<PackageDetails />}
          />

          <Route
            path="/hotels"
            element={<Hotels />}
          />

          <Route
            path="/hotels/:id"
            element={<HotelDetails />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

          {/* Authenticated Users */}

          <Route
            element={
              <ProtectedRoute
                allowedRoles={["ADMIN", "CLIENT"]}
              />
            }
          >
            <Route
              path="/profile"
              element={<Profile />}
            />
          </Route>

          {/* Client Routes */}

          <Route
            element={
              <ProtectedRoute allowedRoles={["CLIENT"]} />
            }
          >
            <Route
              path="/account"
              element={<ClientDashboard />}
            />
            <Route
              path="/bookings"
              element={<ClientDashboard />}
            />
          </Route>

          {/* Admin Routes */}

          <Route
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]} />
            }
          >
            <Route
              path="/admin"
              element={<AdminDashboard />}
            />
          </Route>

          {/* Page Not Found */}

          <Route
            path="*"
            element={<h1>Page not found!</h1>}
          />

        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;