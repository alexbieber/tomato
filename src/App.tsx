import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BrowserApp } from './browser/BrowserApp'
import { Landing } from './marketing/landing'
import { Pricing, Privacy } from './marketing/pages'
import {
  BenchmarksPage,
  BlogHub,
  BlogPost,
  ContactPage,
  DownloadPage,
  ExpandedAbout,
  FeaturePage,
  FeaturesHub,
  GuideAgentic,
  GuideAgents,
  GuideMcp,
  SecurityPage,
  TeamsPage,
  Tutorials,
  UseCaseHub,
  UseCasePage,
} from './marketing/site'

const Router = window.location.protocol === 'file:' ? HashRouter : BrowserRouter

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/use-cases" element={<UseCaseHub />} />
        <Route path="/use-cases/:slug" element={<UseCasePage />} />
        <Route path="/features" element={<FeaturesHub />} />
        <Route path="/features/:slug" element={<FeaturePage />} />
        <Route path="/blog" element={<BlogHub />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/download" element={<DownloadPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="/teams" element={<TeamsPage />} />
        <Route path="/benchmarks" element={<BenchmarksPage />} />
        <Route path="/tutorials" element={<Tutorials />} />
        <Route path="/guides/agents-vs-chatbots" element={<GuideAgents />} />
        <Route path="/guides/mcp" element={<GuideMcp />} />
        <Route path="/guides/what-is-an-agentic-browser" element={<GuideAgentic />} />
        <Route path="/about" element={<ExpandedAbout />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/app" element={<BrowserApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}
