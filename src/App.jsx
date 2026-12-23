import { useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import BootLoader from './components/BootLoader.jsx';
import SceneStage from './components/SceneStage.jsx';
import ThemeDock from './components/ThemeDock.jsx';
import InteractiveDock from './components/InteractiveDock.jsx';
import Home from './pages/Home.jsx';
import Events from './pages/Events.jsx';
import Workshops from './pages/Workshops.jsx';
import Departments from './pages/Departments.jsx';
import Panel from './pages/Panel.jsx';
import Join from './pages/Join.jsx';
import { useSceneState } from './context/SceneStateContext.jsx';

const ROUTE_META = {
  '/': { label: 'Home', device: 'laptop' },
  '/events': { label: 'Events', device: 'camera' },
  '/workshops': { label: 'Workshops', device: 'algo' },
  '/departments': { label: 'Departments', device: 'server' },
  '/panel': { label: 'Panel', device: 'monitor' },
  '/join': { label: 'Join SDC', device: 'phone' },
};

function App() {
  const { pathname } = useLocation();
  const meta = ROUTE_META[pathname] || ROUTE_META['/'];
  const { sceneInspect, resetSceneView } = useSceneState();

  const [bootState, setBootState] = useState({
    active: true,
    isInitial: true,
    label: meta.label,
    key: 0,
  });
  const [scenePhase, setScenePhase] = useState('booting'); // 'booting' | 'docked'
  const firstRenderRef = useRef(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    resetSceneView();
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setScenePhase('booting');
    setBootState((prev) => ({
      active: true,
      isInitial: false,
      label: meta.label,
      key: prev.key + 1,
    }));
  }, [pathname, meta.label, resetSceneView]);

  const handleDockStart = useCallback(() => {
    setScenePhase('docked');
  }, []);

  const handleBootFinish = useCallback(() => {
    setBootState((prev) => ({ ...prev, active: false }));
  }, []);

  return (
    <div className="site">
      {/* Persistent full-viewport 3D background stage */}
      <SceneStage device={meta.device} phase={scenePhase} />

      {/* Translucent ASCII decoder boot & route transition HUD */}
      <BootLoader
        key={bootState.key}
        active={bootState.active}
        isInitial={bootState.isInitial}
        routeLabel={bootState.label}
        onDockStart={handleDockStart}
        onFinish={handleBootFinish}
      />

      {/* Foreground semantic UI smoothly reveals once the 3D device docks to the side */}
      <div
        className={`site-layer ${scenePhase === 'docked' ? 'is-visible' : 'is-booting'} ${
          sceneInspect ? 'is-inspect' : ''
        }`}
      >
        <Navbar />
        <main className="page-main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<Events />} />
            <Route path="/workshops" element={<Workshops />} />
            <Route path="/departments" element={<Departments />} />
            <Route path="/panel" element={<Panel />} />
            <Route path="/join" element={<Join />} />
          </Routes>
        </main>
        <Footer />
      </div>

      {scenePhase === 'docked' && <InteractiveDock route={pathname} />}
      <ThemeDock />
    </div>
  );
}

export default App;
