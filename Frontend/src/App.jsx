import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import CatalogPage from "./pages/CatalogPage";
import Packages from "./pages/Packages";
import PackageDetails from "./pages/PackageDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";

import "./styles/auth.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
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