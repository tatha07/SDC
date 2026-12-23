import LeadCard from '../components/LeadCard.jsx';
import { panel } from '../data/content.js';

function Panel() {
  const members = panel.filter((p) => p && p.name);

  return (
    <section className="section page-head" style={{ borderBottom: 'none' }}>
      <div className="container">
        <div className="page-split">
          <div className="page-split-copy">
            <p className="eyebrow">
              <span className="idx">04</span> Core panel
            </p>
            <h2>The people running SDC.</h2>
            <p className="section-lead">
              The core panel sets the direction, coordinates the calendar, and keeps every department aligned through
              the semester.
            </p>
          </div>
          <div className="page-split-spacer" aria-hidden="true" />
        </div>

        <div className="panel-grid">
          {members.map((p) => (
            <LeadCard key={p.name} person={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Panel;
