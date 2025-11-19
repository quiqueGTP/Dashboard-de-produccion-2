
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import PlanningPage from './pages/PlanningPage';
import DashboardPage from './pages/DashboardPage';

const App: React.FC = () => {
  return (
    <div className="bg-slate-100 dark:bg-slate-900 min-h-screen">
      <HashRouter>
        <Routes>
          <Route path="/" element={<PlanningPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </HashRouter>
    </div>
  );
};

export default App;
