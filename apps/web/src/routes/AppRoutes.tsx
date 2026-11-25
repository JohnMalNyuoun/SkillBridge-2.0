import { Route, Routes } from "react-router-dom";
import { SiteLayout } from "../layouts/SiteLayout";
import { AboutPage } from "../pages/AboutPage";
import { HomePage } from "../pages/HomePage";
import { LearningOpportunitiesPage } from "../pages/LearningOpportunitiesPage";
import { NotFoundPage } from "../pages/NotFoundPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route
          path="learning-opportunities"
          element={<LearningOpportunitiesPage />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
