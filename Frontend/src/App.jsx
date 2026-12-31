import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import CatalogPage from "./pages/CatalogPage";
import Packages from "./pages/Packages";
import PackageDetails from "./pages/PackageDetails";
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
            path="/destinacionet"
            element={<CatalogPage type="destinations" />}
          />

          <Route
            path="/paketat"
            element={<Packages />}
          />

          <Route
            path="/paketat/:id"
            element={<PackageDetails />}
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
              path="/profili"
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
              path="/llogaria"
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
            element={<h1>Faqja nuk u gjet!</h1>}
          />

        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;