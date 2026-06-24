import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './components/dashboard/Dashboard';
import ProjectDashboard from './components/dashboard/ProjectDashboard';
import Builder from './components/Builder';
import IframeCanvas from './components/IframeCanvas';
import PreviewPage from './components/PreviewPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/project/:projectId" element={<ProjectDashboard />} />
        <Route path="/editor/:pageId" element={<Builder />} />
        <Route path="/iframe/:pageId" element={<IframeCanvas />} />
        <Route path="/preview/:pageId" element={<PreviewPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
