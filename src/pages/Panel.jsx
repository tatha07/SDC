import LeadCard from '../components/LeadCard.jsx';
import { departments, normalizeColeads, panel } from '../data/content.js';
import { useSceneState } from '../context/SceneStateContext.jsx';

function Panel() {
  const { setPanelTreeView, setPanelTreeScroll } = useSceneState();
  const members = panel.filter((p) => p && p.name);
  const president = members[0];
  const executives = members.slice(1);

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
              The core panel sets the direction, coordinates the calendar, and connects directly to every department
              lead and co-lead below — mirrored live on the 3D display.
            </p>
          </div>
          <div className="page-split-spacer" aria-hidden="true" />
        </div>

        <div className="panel-grid">
          {members.map((p) => (
            <LeadCard key={p.name} person={p} />
          ))}
        </div>

        <div className="org-tree-section">
          <div className="org-tree-head">
            <div>
              <p className="eyebrow">
                <span className="idx">05</span> Organization tree
              </p>
              <h3>From core panel to every department &amp; co-lead.</h3>
            </div>
            <div className="org-tree-actions">
              <button
                type="button"
                className="dock-chip"
                onClick={() => {
                  setPanelTreeView('core');
                  setPanelTreeScroll(0);
                }}
              >
                Focus Core
              </button>
              <button
                type="button"
                className="dock-chip"
                onClick={() => {
                  setPanelTreeView('depts');
                  setPanelTreeScroll(0);
                }}
              >
                Focus Teams
              </button>
              <button
                type="button"
                className="dock-chip"
                onClick={() => {
                  setPanelTreeView('full');
                  setPanelTreeScroll(0.5);
                }}
              >
                Pan Full 3D Tree
              </button>
            </div>
          </div>

          <div className="org-tree">
            {president && (
              <div className="org-tier org-tier-root">
                <a
                  href={president.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="org-node org-node-root"
                >
                  <span className="org-node-role">President</span>
                  <span className="org-node-name">{president.name}</span>
                  <span className="org-node-link">LinkedIn ↗</span>
                </a>
              </div>
            )}

            <div className="org-connector-down" aria-hidden="true" />

            <div className="org-tier org-tier-execs">
              {executives.map((exec) => (
                <a
                  key={exec.name}
                  href={exec.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="org-node org-node-exec"
                >
                  <span className="org-node-role">{exec.title.replace(', SDC VITB', '')}</span>
                  <span className="org-node-name">{exec.name}</span>
                  <span className="org-node-link">LinkedIn ↗</span>
                </a>
              ))}
            </div>

            <div className="org-connector-down" aria-hidden="true" />

            <div className="org-tier org-tier-depts">
              {departments.map((d) => {
                const coleads = normalizeColeads(d);
                return (
                  <div key={d.name} className="org-branch">
                    <div className="org-branch-head">{d.name}</div>
                    <div className="org-branch-stem" aria-hidden="true" />
                    <a
                      href={d.linkedin || 'https://www.linkedin.com/company/sdcvitb/'}
                      target="_blank"
                      rel="noreferrer"
                      className="org-node org-node-lead"
                    >
                      <span className="org-node-role">Lead</span>
                      <span className="org-node-name">{d.lead}</span>
                      <span className="org-node-link">LinkedIn ↗</span>
                    </a>
                    {coleads.map((c) => (
                      <div key={c.name} className="org-colead-wrap">
                        <div className="org-branch-stem" aria-hidden="true" />
                        <a
                          href={c.linkedin || 'https://www.linkedin.com/company/sdcvitb/'}
                          target="_blank"
                          rel="noreferrer"
                          className="org-node org-node-colead"
                        >
                          <span className="org-node-role">Co-lead</span>
                          <span className="org-node-name">{c.name}</span>
                          <span className="org-node-link">LinkedIn ↗</span>
                        </a>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Panel;
