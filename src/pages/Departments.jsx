import { departments, normalizeColeads } from '../data/content.js';
import { useSceneState } from '../context/SceneStateContext.jsx';

function initials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '··';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function peopleOf(d) {
  const lead = typeof d.lead === 'string' ? d.lead.trim() : '';
  const leadLinkedin = d.linkedin || d.Lead_linkedin || '';
  const leadGithub = d.github || d.Lead_github || '';
  const coleads = normalizeColeads(d);

  return [
    ...(lead ? [{ name: lead, role: 'Lead', linkedin: leadLinkedin, github: leadGithub }] : []),
    ...coleads,
  ];
}

function Person({ name, role, linkedin, github }) {
  return (
    <div className="person">
      <div className="person-avatar" aria-hidden="true">
        {initials(name)}
      </div>
      <div className="person-info">
        <div className="person-name">{name}</div>
        <div className="person-role">{role}</div>
      </div>
      {(linkedin || github) && (
        <div className="person-links" onClick={(e) => e.stopPropagation()}>
          {github && (
            <a href={github} target="_blank" rel="noreferrer" className="person-link">
              GitHub ↗
            </a>
          )}
          {linkedin && (
            <a href={linkedin} target="_blank" rel="noreferrer" className="person-link">
              LinkedIn ↗
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function Departments() {
  const { selectedBlade, setSelectedBlade } = useSceneState();

  return (
    <section className="section page-head" style={{ borderBottom: 'none' }}>
      <div className="container">
        <div className="page-split">
          <div className="page-split-copy">
            <p className="eyebrow">
              <span className="idx">03</span> Departments
            </p>
            <h2>Six departments, one club.</h2>
            <p className="section-lead">
              Select any department card or hub control to rotate the 3D orbital core and bring that team’s display
              pod forward. Every lead and co-lead has their own profile link below.
            </p>
          </div>
          <div className="page-split-spacer" aria-hidden="true" />
        </div>

        <div className="dept-grid">
          {departments.map((d, i) => {
            const people = peopleOf(d);
            const isSelected = selectedBlade === i;

            return (
              <article
                key={d.name}
                className={isSelected ? 'dept is-selected' : 'dept'}
                onClick={() => setSelectedBlade(i)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedBlade(i);
                  }
                }}
              >
                <div className="dept-top">
                  <span className="dept-idx">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{d.name}</h3>
                  {isSelected && <span className="dept-active-tag">Front pod</span>}
                </div>
                <p className="dept-blurb">{d.blurb}</p>
                <div className="dept-people">
                  {people.map((p) => (
                    <Person
                      key={`${p.role}-${p.name}`}
                      name={p.name}
                      role={p.role}
                      linkedin={p.linkedin}
                      github={p.github}
                    />
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Departments;
