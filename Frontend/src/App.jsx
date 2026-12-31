import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import CatalogPage from "./pages/CatalogPage";
import Packages from "./pages/Packages";
import PackageDetails from "./pages/PackageDetails";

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
            path="*"
            element={<h1>Faqja nuk u gjet!</h1>}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;