function pad(n) {
  return String(n + 1).padStart(2, '0');
}

function Frame({ slide, n, active, onSelect }) {
  const interactive = typeof onSelect === 'function';
  return (
    <figure
      className={active ? 'frame is-active' : interactive ? 'frame is-clickable' : 'frame'}
      onClick={interactive ? () => onSelect(slide) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(slide);
              }
            }
          : undefined
      }
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-pressed={interactive ? active : undefined}
      title={interactive ? `View ${slide.title} on the 3D camera` : undefined}
    >
      {slide.image ? (
        <img src={slide.image} alt={slide.title} />
      ) : (
        <div className="frame-empty">
          <span className="fidx">{pad(n)}</span>
        </div>
      )}
      <figcaption>
        <span className="cidx">{pad(n)}</span>
        {slide.title}
        {active && <span className="frame-live-tag">On camera</span>}
      </figcaption>
    </figure>
  );
}

// Free-flowing strip: the track is duplicated so the CSS animation loops
// seamlessly with no visible jump. Pauses on hover; still on reduced-motion.
function Marquee({ slides, reverse = false, activeTitle = '', onSelect }) {
  const loop = [...slides, ...slides];

  return (
    <div className="marquee" aria-label="Event photos">
      <div className={reverse ? 'marquee-track reverse' : 'marquee-track'}>
        {loop.map((slide, i) => (
          <Frame
            key={`${slide.title}-${i}`}
            slide={slide}
            n={slide.originalIndex ?? i % slides.length}
            active={Boolean(activeTitle) && slide.title === activeTitle}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

export default Marquee;
