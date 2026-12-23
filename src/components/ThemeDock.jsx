import { useState } from 'react';
import { Palette, X } from 'lucide-react';
import { THEMES } from '../data/themes.js';
import { useTheme } from '../context/ThemeContext.jsx';

function ThemeDock() {
  const { theme, themeId, setThemeId } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <aside className="theme-dock" aria-label="Color scheme explorer">
      {open && (
        <div className="theme-panel" role="dialog" aria-label="Select color scheme">
          <div className="theme-panel-head">
            <div>
              <span className="theme-panel-title">Palette explorer</span>
              <span className="theme-panel-sub">Updates UI, loader &amp; 3D scenes</span>
            </div>
            <button
              type="button"
              className="theme-close"
              onClick={() => setOpen(false)}
              aria-label="Close palette explorer"
            >
              <X size={15} />
            </button>
          </div>
          <div className="theme-list">
            {THEMES.map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={active ? 'theme-option active' : 'theme-option'}
                  aria-pressed={active}
                >
                  <span className="theme-swatches" aria-hidden="true">
                    {t.swatch.map((hex) => (
                      <span key={hex} style={{ backgroundColor: hex }} />
                    ))}
                  </span>
                  <span className="theme-option-copy">
                    <span className="theme-option-name">{t.name}</span>
                    <span className="theme-option-note">{t.note}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        className="theme-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Change color scheme (current: ${theme.name})`}
      >
        <Palette size={15} />
        <span className="theme-trigger-label">{theme.name}</span>
        <span className="theme-trigger-dots" aria-hidden="true">
          <span style={{ backgroundColor: theme.swatch[0] }} />
          <span style={{ backgroundColor: theme.swatch[1] }} />
        </span>
      </button>
    </aside>
  );
}

export default ThemeDock;
