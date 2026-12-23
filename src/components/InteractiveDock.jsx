import { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  GitFork,
  Layers,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  Rotate3D,
  RotateCcw,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CODE_SNIPPETS, useSceneState } from '../context/SceneStateContext.jsx';
import { departments, eventPhotos } from '../data/content.js';

function ZoomControls() {
  const {
    sceneZoom,
    adjustZoom,
    sceneInspect,
    sceneDragMode,
    setSceneDragMode,
    toggleInspect,
    resetSceneView,
  } = useSceneState();
  const pct = Math.round(sceneZoom * 100);

  return (
    <div className="dock-zoom" role="group" aria-label="3D view and zoom controls">
      <div className="dock-seg" role="group" aria-label="Drag mode">
        <button
          type="button"
          className={sceneDragMode === 'orbit' ? 'dock-seg-btn active' : 'dock-seg-btn'}
          onClick={() => setSceneDragMode('orbit')}
          title="Drag to rotate 3D object"
          aria-pressed={sceneDragMode === 'orbit'}
        >
          <Rotate3D size={13} />
          <span>Orbit</span>
        </button>
        <button
          type="button"
          className={sceneDragMode === 'move' ? 'dock-seg-btn active' : 'dock-seg-btn'}
          onClick={() => setSceneDragMode('move')}
          title="Drag to move the 3D frame anywhere on screen"
          aria-pressed={sceneDragMode === 'move'}
        >
          <Move size={13} />
          <span>Move</span>
        </button>
      </div>
      <button
        type="button"
        className="dock-icon-btn"
        onClick={() => adjustZoom(-0.2)}
        disabled={sceneZoom <= 0.76}
        aria-label="Zoom out 3D object"
        title="Zoom out"
      >
        <ZoomOut size={14} />
      </button>
      <button
        type="button"
        className="dock-zoom-val"
        onClick={resetSceneView}
        title="Reset zoom, rotation, and frame position"
        aria-label={`Zoom ${pct}%, click to reset view`}
      >
        {pct}%
      </button>
      <button
        type="button"
        className="dock-icon-btn"
        onClick={() => adjustZoom(0.2)}
        disabled={sceneZoom >= 2.39}
        aria-label="Zoom in 3D object"
        title="Zoom in"
      >
        <ZoomIn size={14} />
      </button>
      <button
        type="button"
        className={sceneInspect ? 'dock-btn active' : 'dock-btn'}
        onClick={toggleInspect}
        aria-pressed={sceneInspect}
        title={
          sceneInspect
            ? 'Exit inspect (Esc) · Use Move or right-drag to slide frame'
            : 'Center & zoom in (use Move or Shift+drag to slide frame)'
        }
      >
        {sceneInspect ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        <span>{sceneInspect ? 'Exit zoom' : 'Inspect'}</span>
      </button>
    </div>
  );
}

function InteractiveDock({ route }) {
  const s = useSceneState();
  const [barOpen, setBarOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  const knownRoutes = ['/', '/events', '/workshops', '/departments', '/panel', '/join'];
  if (!knownRoutes.includes(route)) return null;

  const collapse = () => {
    setEditorOpen(false);
    setBarOpen(false);
  };

  if (!barOpen) {
    return (
      <aside className="interactive-dock" aria-label="3D controls">
        <button
          type="button"
          className={s.sceneInspect ? 'dock-collapse-trigger active' : 'dock-collapse-trigger'}
          onClick={() => setBarOpen(true)}
          aria-expanded={false}
          aria-label="Open 3D controls and zoom bar"
        >
          <SlidersHorizontal size={15} />
          <span>{s.sceneInspect ? `Inspect · ${Math.round(s.sceneZoom * 100)}%` : '3D Controls'}</span>
        </button>
      </aside>
    );
  }

  return (
    <aside className="interactive-dock" aria-label="Interactive 3D controls">
      {route === '/' && editorOpen && (
        <div className="dock-popover" role="dialog" aria-label="Live JavaScript editor for 3D laptop">
          <div className="dock-popover-head">
            <div>
              <span className="dock-popover-title">3D Laptop Sandbox</span>
              <span className="dock-popover-sub">Code runs live on the floating laptop screen</span>
            </div>
            <button
              type="button"
              className="theme-close"
              onClick={() => setEditorOpen(false)}
              aria-label="Close code editor"
            >
              <X size={15} />
            </button>
          </div>

          <div className="dock-snippets">
            {Object.entries(CODE_SNIPPETS).map(([key, snip]) => (
              <button
                key={key}
                type="button"
                className="dock-chip"
                onClick={() => {
                  s.setLaptopCode(snip.code);
                  s.runLaptopCode(snip.code);
                }}
              >
                {snip.label}
              </button>
            ))}
          </div>

          <textarea
            className="dock-code-area"
            rows={8}
            spellCheck={false}
            aria-label="JavaScript code to run on 3D laptop"
            value={s.laptopCode}
            onChange={(e) => s.setLaptopCode(e.target.value)}
          />

          <div className="dock-editor-foot">
            <label className="dock-slider-label">
              <span>Lid angle</span>
              <input
                type="range"
                min={-0.25}
                max={0.35}
                step={0.02}
                value={s.laptopLidAngle}
                onChange={(e) => s.setLaptopLidAngle(Number(e.target.value))}
              />
            </label>
            <button type="button" className="dock-btn-primary" onClick={() => s.runLaptopCode()}>
              <Play size={13} />
              <span>Run on 3D</span>
            </button>
          </div>

          <div className={s.laptopError ? 'dock-output is-error' : 'dock-output'}>
            {s.laptopOutput.map((line, i) => (
              <div key={i}>&gt; {line}</div>
            ))}
          </div>
        </div>
      )}

      <div className="dock-bar dock-bar-wrap">
        {route === '/' && (
          <>
            <button
              type="button"
              className={editorOpen ? 'dock-btn active' : 'dock-btn'}
              onClick={() => setEditorOpen((v) => !v)}
              aria-expanded={editorOpen}
            >
              <Code2 size={15} />
              <span>{editorOpen ? 'Hide editor' : 'Code on 3D'}</span>
            </button>
            <button
              type="button"
              className="dock-btn-primary"
              onClick={() => s.runLaptopCode()}
              title="Run current code on the 3D laptop"
            >
              <Play size={13} />
              <span>Run</span>
            </button>
          </>
        )}

        {route === '/events' && (
          <>
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => s.selectEventPhoto(s.eventPhotoIndex - 1)}
              aria-label="Previous event photo on camera"
            >
              <ChevronLeft size={15} />
            </button>
            <div className="dock-readout">
              <span className="dock-readout-idx">
                {String(s.eventPhotoIndex + 1).padStart(2, '0')}/{String(eventPhotos.length).padStart(2, '0')}
              </span>
              <span className="dock-readout-text">{eventPhotos[s.eventPhotoIndex]?.title}</span>
            </div>
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => s.selectEventPhoto(s.eventPhotoIndex + 1)}
              aria-label="Next event photo on camera"
            >
              <ChevronRight size={15} />
            </button>
          </>
        )}

        {route === '/workshops' && (
          <>
            <div className="dock-seg">
              {['bubble', 'selection', 'insertion'].map((algo) => (
                <button
                  key={algo}
                  type="button"
                  className={s.algoType === algo ? 'dock-seg-btn active' : 'dock-seg-btn'}
                  onClick={() => s.setAlgoType(algo)}
                >
                  {algo[0].toUpperCase() + algo.slice(1)}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => s.setAlgoRunning((r) => !r)}
              aria-label={s.algoRunning ? 'Pause sort' : 'Play sort'}
              title={s.algoRunning ? 'Pause' : 'Play'}
            >
              {s.algoRunning ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => s.triggerAlgoCommand('step')}
              aria-label="Step forward"
              title="Step"
            >
              <SkipForward size={14} />
            </button>
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => {
                s.triggerAlgoCommand('shuffle');
                s.setAlgoRunning(true);
              }}
              aria-label="Shuffle bars"
              title="Shuffle"
            >
              <Shuffle size={14} />
            </button>
            <button
              type="button"
              className="dock-chip"
              onClick={() => s.setAlgoSpeed((sp) => (sp >= 2 ? 0.7 : sp < 1 ? 1.2 : 2.1))}
              title="Toggle speed"
            >
              {s.algoSpeed < 1 ? '0.7×' : s.algoSpeed < 1.8 ? '1.2×' : '2.1×'}
            </button>
            <span className="dock-stats">
              {s.algoStats.comparisons} cmp · {s.algoStats.swaps} swp
            </span>
          </>
        )}

        {route === '/departments' && (
          <>
            <span className="dock-label-icon" aria-hidden="true">
              <Layers size={14} />
            </span>
            <div className="dock-seg">
              {departments.map((d, i) => (
                <button
                  key={d.name}
                  type="button"
                  className={s.selectedBlade === i ? 'dock-seg-btn active' : 'dock-seg-btn'}
                  onClick={() => s.setSelectedBlade(i)}
                  title={`Rotate 3D hub to ${d.name}`}
                >
                  {d.name === 'Event Management' ? 'Events' : d.name === 'Social Media' ? 'Social' : d.name}
                </button>
              ))}
            </div>
          </>
        )}

        {route === '/panel' && (
          <>
            <span className="dock-label-icon" aria-hidden="true">
              <GitFork size={14} />
            </span>
            <div className="dock-seg">
              {[
                ['full', 'Full Tree'],
                ['core', 'Core'],
                ['depts', 'Teams'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={s.panelTreeView === id ? 'dock-seg-btn active' : 'dock-seg-btn'}
                  onClick={() => s.setPanelTreeView(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {s.panelTreeView === 'full' && (
              <label className="dock-slider-label">
                <span>Pan</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={s.panelTreeScroll}
                  onChange={(e) => s.setPanelTreeScroll(Number(e.target.value))}
                  aria-label="Pan org tree vertically on 3D monitor"
                />
              </label>
            )}
          </>
        )}

        {route === '/join' && (
          <>
            <span className="dock-label-icon" aria-hidden="true">
              <Smartphone size={14} />
            </span>
            <span className="dock-readout-text">Form mirrors live</span>
            <button
              type="button"
              className={s.phoneFlipped ? 'dock-btn active' : 'dock-btn'}
              onClick={() => s.setPhoneFlipped((f) => !f)}
            >
              <RotateCcw size={13} />
              <span>{s.phoneFlipped ? 'Show screen' : 'Flip phone'}</span>
            </button>
          </>
        )}

        <span className="dock-divider" aria-hidden="true" />
        <ZoomControls />
        <button
          type="button"
          className="dock-icon-btn dock-collapse-btn"
          onClick={collapse}
          aria-label="Collapse 3D controls bar"
          title="Collapse bar"
        >
          <ChevronDown size={15} />
        </button>
      </div>
    </aside>
  );
}

export default InteractiveDock;
