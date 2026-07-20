import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Super8 from "./pages/Super8.jsx";
import Super12 from "./pages/Super12.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/super8" element={<Super8 />} />
      <Route path="/super12" element={<Super12 />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
