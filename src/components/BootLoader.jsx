import { useEffect, useRef, useState } from 'react';
import { BOOT_FRAMES, MATRIX_GLYPHS, ROUTE_BOOT_FRAMES } from '../data/bootFrames.js';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>#*';

function ScrambleText({ text }) {
  const [displayText, setDisplayText] = useState(text);

  useEffect(() => {
    const totalFrames = 14;
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 1;
      const lockProgress = frame / totalFrames;
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ' || ch === '/' || ch === '·') return ch;
          if (lockProgress >= (idx + 1) / text.length) return ch;
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join('');
      setDisplayText(next);
      if (frame >= totalFrames) {
        setDisplayText(text);
        window.clearInterval(id);
      }
    }, 32);
    return () => window.clearInterval(id);
  }, [text]);

  return <span>{displayText}</span>;
}

function Chevron({ direction, isResolved }) {
  return (
    <svg
      viewBox="0 0 28 32"
      fill="none"
      aria-hidden="true"
      className={isResolved ? 'boot-chevron resolved' : 'boot-chevron'}
    >
      {direction === 'left' ? (
        <path
          d="M23 5L5 16L23 27"
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M5 5L23 16L5 27"
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function PixelGlyph({ text, scanPosition, step }) {
  const chars = text.split('');
  const isResolved = step === 9;

  return (
    <div
      key={`${step}-${text}`}
      className={isResolved ? 'boot-glyph resolved' : 'boot-glyph'}
      aria-label={text}
    >
      {chars.map((char, charIdx) => {
        const rows = MATRIX_GLYPHS[char] || MATRIX_GLYPHS['/'];
        return (
          <div key={`${charIdx}-${char}`} className="boot-char">
            {rows.map((rowStr, rowIdx) =>
              rowStr.split('').map((cell, colIdx) => {
                const isOn = cell === '#';
                const directionalRow = scanPosition === 'bottom' ? rowIdx : 6 - rowIdx;
                const delayMs = Math.round(charIdx * 24 + directionalRow * 14 + colIdx * 8);
                return (
                  <span key={`${rowIdx}-${colIdx}`} className="boot-cell">
                    {isOn && (
                      <span
                        className={isResolved ? 'boot-pixel resolved' : 'boot-pixel'}
                        style={{ animationDelay: `${delayMs}ms` }}
                      />
                    )}
                  </span>
                );
              })
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Translucent SDC ASCII decoder HUD overlaid directly on top of the live 3D
 * booting animation. Triggers `onDockStart` as soon as it begins exiting so the
 * 3D hardware device glides seamlessly from center to the side of the page.
 */
function BootLoader({ active, isInitial = false, routeLabel = '', onDockStart, onFinish }) {
  const frames = isInitial ? BOOT_FRAMES : ROUTE_BOOT_FRAMES;
  const [frameIndex, setFrameIndex] = useState(0);
  const [exiting, setExiting] = useState(false);
  const exitedRef = useRef(false);

  const triggerExit = (delayMs = 360) => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setExiting(true);
    onDockStart?.();
    window.setTimeout(() => onFinish?.(), delayMs);
  };

  useEffect(() => {
    if (!active) return undefined;
    exitedRef.current = false;
    setFrameIndex(0);
    setExiting(false);

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFrameIndex(frames.length - 1);
      const t = window.setTimeout(() => triggerExit(200), 220);
      return () => window.clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, frames, routeLabel]);

  useEffect(() => {
    if (!active || exiting) return undefined;
    const current = frames[frameIndex] || frames[frames.length - 1];
    const timer = window.setTimeout(() => {
      if (frameIndex + 1 < frames.length) {
        setFrameIndex((i) => i + 1);
      } else {
        triggerExit(420);
      }
    }, current.durationMs);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, exiting, frameIndex, frames]);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerExit(220);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (!active) return null;

  const currentFrame = frames[frameIndex] || frames[frames.length - 1];
  const isCompact = currentFrame.step === 1;
  const isScanTop = currentFrame.scanPosition === 'top';
  const isResolved = currentFrame.step === 9;

  return (
    <div
      className={exiting ? 'boot-overlay is-exiting' : 'boot-overlay'}
      role="status"
      aria-live="polite"
      aria-label={`Loading ${routeLabel || 'SDC'}`}
      onClick={() => triggerExit(220)}
    >
      <div className="boot-stage">
        <p className="boot-top-label">
          <ScrambleText text={routeLabel ? `LOADING ${routeLabel.toUpperCase()}` : 'LOADING'} />
        </p>

        <div className={isResolved ? 'boot-display resolved' : 'boot-display'}>
          {isResolved && <div className="boot-lock-bloom" aria-hidden="true" />}

          <div
            aria-hidden="true"
            className={isScanTop ? 'boot-scan-line at-top' : 'boot-scan-line at-bottom'}
          >
            <div key={currentFrame.step} className={isScanTop ? 'boot-scan-wake top' : 'boot-scan-wake bottom'} />
            <div className="boot-scan-core" />
          </div>

          <div className={isCompact ? 'boot-brackets compact' : 'boot-brackets expanded'}>
            <Chevron direction="left" isResolved={isResolved} />
            <div className="boot-glyph-slot">
              <PixelGlyph
                text={currentFrame.glyph}
                scanPosition={currentFrame.scanPosition}
                step={currentFrame.step}
              />
            </div>
            <Chevron direction="right" isResolved={isResolved} />
          </div>
        </div>

        <p className="boot-footer-label">LOADING &nbsp;/&nbsp; S &nbsp;·&nbsp; D &nbsp;·&nbsp; C</p>
      </div>
    </div>
  );
}

export default BootLoader;
