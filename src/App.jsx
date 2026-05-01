import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import Overview from './pages/Overview'
import DataPipeline from './pages/DataPipeline'
import Models from './pages/Models'
import RiskEngine from './pages/RiskEngine'
import Execution from './pages/Execution'
import Backtesting from './pages/Backtesting'
import Sentiment from './pages/Sentiment'
import TechStack from './pages/TechStack'
import Research from './pages/Research'
import Roadmap from './pages/Roadmap'

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Header />
        <div className="app-body">
          <Sidebar />
          <main className="app-content">
            <Routes>
              <Route path="/"            element={<Overview />} />
              <Route path="/data"        element={<DataPipeline />} />
              <Route path="/models"      element={<Models />} />
              <Route path="/risk"        element={<RiskEngine />} />
              <Route path="/execution"   element={<Execution />} />
              <Route path="/backtesting" element={<Backtesting />} />
              <Route path="/sentiment"   element={<Sentiment />} />
              <Route path="/stack"       element={<TechStack />} />
              <Route path="/research"    element={<Research />} />
              <Route path="/roadmap"     element={<Roadmap />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  )
}
