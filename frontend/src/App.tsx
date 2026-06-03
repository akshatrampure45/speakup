import { Routes, Route } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import HomePage from '@/pages/HomePage'
import DashboardPage from '@/pages/DashboardPage'
import SpeechPracticePage from '@/pages/SpeechPracticePage'
import BodyLanguagePage from '@/pages/BodyLanguagePage'
import VoiceAnalyzerPage from '@/pages/VoiceAnalyzerPage'
import EyeContactPage from '@/pages/EyeContactPage'
import GamesPage from '@/pages/GamesPage'
import ScenariosPage from '@/pages/ScenariosPage'
import BreathingPage from '@/pages/BreathingPage'
import PosturePage from '@/pages/PosturePage'
import FillerWordHuntGame from '@/pages/games/FillerWordHuntGame'
import SixtySecondPitchGame from '@/pages/games/SixtySecondPitchGame'
import BreathingRhythmGame from '@/pages/games/BreathingRhythmGame'
import ScenarioPracticePage from '@/pages/scenarios/ScenarioPracticePage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="speech" element={<SpeechPracticePage />} />
        <Route path="body" element={<BodyLanguagePage />} />
        <Route path="voice" element={<VoiceAnalyzerPage />} />
        <Route path="eyes" element={<EyeContactPage />} />
        <Route path="games" element={<GamesPage />} />
        <Route path="games/filler-word-hunt" element={<FillerWordHuntGame />} />
        <Route path="games/sixty-second-pitch" element={<SixtySecondPitchGame />} />
        <Route path="games/breathing-rhythm" element={<BreathingRhythmGame />} />
        <Route path="scenarios" element={<ScenariosPage />} />
        <Route path="scenarios/:id" element={<ScenarioPracticePage />} />
        <Route path="breathing" element={<BreathingPage />} />
        <Route path="posture" element={<PosturePage />} />
      </Route>
    </Routes>
  )
}

export default App
