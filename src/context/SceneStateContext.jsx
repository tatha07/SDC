import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { eventPhotos } from '../data/content.js';

export const CODE_SNIPPETS = {
  hello: {
    label: 'Hello SDC',
    code: `// Edit & click Run to execute live on the 3D laptop
const club = "SDC VIT Bhopal";
const tracks = ["Git", "DSA", "AI Labs"];

console.log("Welcome to " + club);
tracks.forEach((t, i) => {
  console.log("0" + (i + 1) + " -> " + t);
});`,
  },
  fib: {
    label: 'Fibonacci',
    code: `function fib(n) {
  const seq = [0, 1];
  for (let i = 2; i < n; i++) {
    seq.push(seq[i - 1] + seq[i - 2]);
  }
  return seq;
}
console.log("fib(8):", fib(8).join(", "));`,
  },
  sort: {
    label: 'Quick Check',
    code: `const scores = [42, 17, 93, 28, 64, 11];
const sorted = [...scores].sort((a, b) => a - b);
console.log("in :", scores.join(" "));
console.log("out:", sorted.join(" "));
console.log("max:", sorted[sorted.length - 1]);`,
  },
};

function runUserCode(code) {
  const logs = [];
  const mockConsole = {
    log: (...args) =>
      logs.push(
        args
          .map((a) => {
            if (typeof a === 'object' && a !== null) {
              try {
                return JSON.stringify(a);
              } catch {
                return String(a);
              }
            }
            return String(a);
          })
          .join(' ')
      ),
    warn: (...args) => logs.push('warn: ' + args.map(String).join(' ')),
    error: (...args) => logs.push('err: ' + args.map(String).join(' ')),
  };

  try {
    // Sandboxed local Function execution (no network/DOM references passed in)
    const fn = new Function('console', `"use strict";\n${code}`);
    const ret = fn(mockConsole);
    if (ret !== undefined && logs.length === 0) logs.push('=> ' + String(ret));
    if (logs.length === 0) logs.push('Executed (no console output).');
    return { output: logs.slice(0, 6), error: false };
  } catch (err) {
    return { output: [String(err?.message || err)], error: true };
  }
}

const SceneStateContext = createContext(null);

export function SceneStateProvider({ children }) {
  // Home — 3D Laptop live code sandbox
  const [laptopCode, setLaptopCode] = useState(CODE_SNIPPETS.hello.code);
  const [laptopOutput, setLaptopOutput] = useState(() => runUserCode(CODE_SNIPPETS.hello.code).output);
  const [laptopError, setLaptopError] = useState(false);
  const [laptopLidAngle, setLaptopLidAngle] = useState(0); // -0.25 .. 0.35
  const [laptopRunCount, setLaptopRunCount] = useState(0);

  const runLaptopCode = useCallback(
    (overrideCode) => {
      const target = typeof overrideCode === 'string' ? overrideCode : laptopCode;
      const res = runUserCode(target);
      setLaptopOutput(res.output);
      setLaptopError(res.error);
      setLaptopRunCount((c) => c + 1);
    },
    [laptopCode]
  );

  // Events — 3D Camera photo viewer
  const [eventPhotoIndex, setEventPhotoIndex] = useState(0);
  const [cameraShutterTick, setCameraShutterTick] = useState(0);

  const selectEventPhoto = useCallback((idx) => {
    const len = eventPhotos.length || 1;
    setEventPhotoIndex(((idx % len) + len) % len);
    setCameraShutterTick((t) => t + 1);
  }, []);

  // Workshops — 3D Algorithm visualizer
  const [algoType, setAlgoType] = useState('bubble'); // 'bubble' | 'selection' | 'insertion'
  const [algoRunning, setAlgoRunning] = useState(true);
  const [algoSpeed, setAlgoSpeed] = useState(1); // 0.6 .. 2.2
  const [algoCommand, setAlgoCommand] = useState({ type: 'none', id: 0 });
  const [algoStats, setAlgoStats] = useState({ comparisons: 0, swaps: 0, sorted: false, stepLabel: 'Ready' });

  const triggerAlgoCommand = useCallback((type) => {
    setAlgoCommand((prev) => ({ type, id: prev.id + 1 }));
  }, []);

  // Departments — 3D Server blade drawer selector
  const [selectedBlade, setSelectedBlade] = useState(0);

  // Panel — 3D Ultrawide Monitor full org tree view & scroll
  const [panelTreeView, setPanelTreeView] = useState('full'); // 'full' | 'core' | 'depts'
  const [panelTreeScroll, setPanelTreeScroll] = useState(0); // 0 .. 1

  // Join — 3D Handheld live form mirroring & flip
  const [joinPreview, setJoinPreview] = useState({
    name: '',
    regNumber: '',
    repoUrl: '',
    project: '',
  });
  const [phoneFlipped, setPhoneFlipped] = useState(false);

  // Global 3D Zoom, Inspect & Drag Mode ('orbit' | 'move')
  const [sceneZoom, setSceneZoomState] = useState(1); // 0.75 .. 2.4
  const [sceneInspect, setSceneInspect] = useState(false);
  const [sceneDragMode, setSceneDragMode] = useState('orbit'); // 'orbit' | 'move'
  const [viewResetTick, setViewResetTick] = useState(0);

  const setSceneZoom = useCallback((val) => {
    setSceneZoomState((prev) => {
      const next = typeof val === 'function' ? val(prev) : val;
      return Math.min(2.4, Math.max(0.75, Number(next.toFixed(2))));
    });
  }, []);

  const adjustZoom = useCallback((delta) => {
    setSceneZoomState((prev) => Math.min(2.4, Math.max(0.75, Number((prev + delta).toFixed(2)))));
  }, []);

  const resetSceneView = useCallback(() => {
    setSceneZoomState(1);
    setSceneInspect(false);
    setSceneDragMode('orbit');
    setViewResetTick((t) => t + 1);
  }, []);

  const toggleInspect = useCallback(() => {
    setSceneInspect((prev) => {
      const next = !prev;
      setSceneZoomState(next ? 1.55 : 1);
      if (!next) {
        setViewResetTick((t) => t + 1);
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      laptopCode,
      setLaptopCode,
      laptopOutput,
      laptopError,
      laptopLidAngle,
      setLaptopLidAngle,
      laptopRunCount,
      runLaptopCode,

      eventPhotoIndex,
      selectEventPhoto,
      cameraShutterTick,

      algoType,
      setAlgoType,
      algoRunning,
      setAlgoRunning,
      algoSpeed,
      setAlgoSpeed,
      algoCommand,
      triggerAlgoCommand,
      algoStats,
      setAlgoStats,

      selectedBlade,
      setSelectedBlade,

      panelTreeView,
      setPanelTreeView,
      panelTreeScroll,
      setPanelTreeScroll,

      joinPreview,
      setJoinPreview,
      phoneFlipped,
      setPhoneFlipped,

      sceneZoom,
      setSceneZoom,
      adjustZoom,
      sceneInspect,
      setSceneInspect,
      sceneDragMode,
      setSceneDragMode,
      viewResetTick,
      toggleInspect,
      resetSceneView,
    }),
    [
      laptopCode,
      laptopOutput,
      laptopError,
      laptopLidAngle,
      laptopRunCount,
      runLaptopCode,
      eventPhotoIndex,
      selectEventPhoto,
      cameraShutterTick,
      algoType,
      algoRunning,
      algoSpeed,
      algoCommand,
      triggerAlgoCommand,
      algoStats,
      selectedBlade,
      panelTreeView,
      panelTreeScroll,
      joinPreview,
      phoneFlipped,
      sceneZoom,
      setSceneZoom,
      adjustZoom,
      sceneInspect,
      sceneDragMode,
      viewResetTick,
      toggleInspect,
      resetSceneView,
    ]
  );

  return <SceneStateContext.Provider value={value}>{children}</SceneStateContext.Provider>;
}

export function useSceneState() {
  const ctx = useContext(SceneStateContext);
  if (!ctx) throw new Error('useSceneState must be used inside SceneStateProvider');
  return ctx;
}
