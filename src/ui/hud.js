import { DESIGN_THEMES } from '../data/themes.js';

export function setupHud(layout, state, callbacks) {
  const roomBar = document.getElementById('room-bar');
  const themeList = document.getElementById('theme-list');
  const designDrawer = document.getElementById('design-drawer');

  // 1. Room pills
  roomBar.innerHTML = '';
  for (const room of layout.rooms) {
    const btn = document.createElement('button');
    btn.className = 'room-pill';
    btn.dataset.room = room.id;
    btn.textContent = room.name;
    btn.addEventListener('click', () => callbacks.onSelectRoom(room.id));
    roomBar.appendChild(btn);
  }

  // 2. Design theme cards
  themeList.innerHTML = '';
  for (const theme of Object.values(DESIGN_THEMES)) {
    const card = document.createElement('button');
    card.className = `theme-card ${theme.id === state.themeId ? 'active' : ''}`;
    card.dataset.theme = theme.id;
    card.innerHTML = `
      <div class="swatches">
        <span style="background:#${theme.wallColor.toString(16).padStart(6, '0')}"></span>
        <span style="background:#${theme.laminateSecondary.toString(16).padStart(6, '0')}"></span>
        <span style="background:#${theme.brassColor.toString(16).padStart(6, '0')}"></span>
      </div>
      <div class="theme-text">
        <strong>${theme.name}</strong>
        <small>${theme.subtitle}</small>
      </div>
    `;
    card.addEventListener('click', () => {
      document.querySelectorAll('.theme-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      callbacks.onChangeTheme(theme.id);
    });
    themeList.appendChild(card);
  }

  // 3. View switcher
  document.querySelectorAll('.view-switcher .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onChangeView(btn.dataset.view);
    });
  });

  // 4. Segmented client decision controls
  const bindSeg = (containerId, cb) => {
    const el = document.getElementById(containerId);
    el.querySelectorAll('.seg').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.querySelectorAll('.seg').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        cb(btn.dataset.val);
      });
    });
  };

  bindSeg('ctrl-master-wall', (val) => callbacks.onOptionChange('masterWall', val));
  bindSeg('ctrl-living-media', (val) => callbacks.onOptionChange('livingMedia', val));
  bindSeg('ctrl-partition', (val) => callbacks.onOptionChange('partition', val));
  bindSeg('ctrl-lighting', (val) => callbacks.onChangeLighting(val));

  // 5. Guided Tour, 1-Click Snapshot, Video Recorder & Panel Toggle
  document.getElementById('btn-snapshot').addEventListener('click', () => callbacks.onSnapshot());
  document.getElementById('btn-record').addEventListener('click', () => callbacks.onToggleRecord());
  document.getElementById('btn-tour').addEventListener('click', () => callbacks.onToggleTour());
  document.getElementById('btn-panel-toggle').addEventListener('click', () => {
    designDrawer.classList.toggle('open');
  });

  // 6. Audit & Assumptions Modal
  const auditModal = document.getElementById('audit-modal');
  const auditBody = document.getElementById('audit-modal-body');
  populateAuditModal(auditBody, layout);
  document.getElementById('btn-audit').addEventListener('click', () => {
    auditModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-audit').addEventListener('click', () => {
    auditModal.classList.add('hidden');
  });
  auditModal.addEventListener('click', (e) => {
    if (e.target === auditModal) auditModal.classList.add('hidden');
  });

  // 7. Mobile Virtual Joystick
  setupMobileJoystick(callbacks.onJoystick);

  return {
    updateActiveRoom(room) {
      if (!room) return;
      document.querySelectorAll('.room-pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.room === room.id);
      });
      document.getElementById('active-room-subtitle').textContent = `${room.name} · ${room.widthM.toFixed(2)}m × ${room.lengthM.toFixed(2)}m (${room.areaM2.toFixed(1)} m²)`;
      document.getElementById('info-room-name').textContent = room.name;
      document.getElementById('info-room-metrics').textContent =
        `${room.widthM.toFixed(2)}m × ${room.lengthM.toFixed(2)}m · ${room.areaM2.toFixed(1)} m² (${Math.round(room.areaM2 * 10.764)} sq ft) · Builder: ${room.builderDimLabel}`;
      document.getElementById('info-room-notes').textContent = room.notes;
    },
    updateViewButtons(mode) {
      document.querySelectorAll('.view-switcher .pill-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.view === mode);
      });
    },
    updateTourButton(active) {
      document.getElementById('btn-tour').classList.toggle('active', active);
    },
    updateRecordButton(recording, elapsedSec = 0) {
      const btn = document.getElementById('btn-record');
      const label = document.getElementById('btn-record-label');
      btn.classList.toggle('recording', recording);
      if (recording) {
        const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const ss = String(elapsedSec % 60).padStart(2, '0');
        label.textContent = `Stop & Save (${mm}:${ss})`;
      } else {
        label.textContent = 'Record Video';
      }
    }
  };
}

function setupMobileJoystick(onJoystick) {
  const zone = document.getElementById('joystick-move');
  const knob = document.getElementById('joystick-knob');
  if (!zone || !knob) return;

  const maxR = 36;
  let activeTouchId = null;

  const updateStick = (clientX, clientY) => {
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onJoystick?.(dx / maxR, dy / maxR);
  };

  zone.addEventListener(
    'touchstart',
    (e) => {
      e.stopPropagation();
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      updateStick(t.clientX, t.clientY);
    },
    { passive: true }
  );

  zone.addEventListener(
    'touchmove',
    (e) => {
      e.stopPropagation();
      for (const t of e.touches) {
        if (t.identifier === activeTouchId) {
          updateStick(t.clientX, t.clientY);
        }
      }
    },
    { passive: true }
  );

  const resetStick = () => {
    activeTouchId = null;
    knob.style.transform = 'translate(0px, 0px)';
    onJoystick?.(0, 0);
  };
  zone.addEventListener('touchend', resetStick);
  zone.addEventListener('touchcancel', resetStick);
}

function populateAuditModal(container, layout) {
  const incHtml = layout.architecturalInconsistencies
    .map(
      (inc) => `
      <div class="audit-item severity-${inc.severity}">
        <div class="audit-item-head">
          <span class="tag">${inc.id}</span>
          <span class="sev-badge">${inc.severity.toUpperCase()}</span>
          <strong>${inc.title}</strong>
        </div>
        <p>${inc.description}</p>
      </div>`
    )
    .join('');

  const assumpHtml = layout.assumptions
    .map(
      (a) => `
      <div class="audit-item">
        <div class="audit-item-head">
          <span class="tag">${a.id}</span>
          <strong>${a.parameter}: ${a.assumedValue}</strong>
        </div>
        <p>${a.reason}</p>
      </div>`
    )
    .join('');

  const roomRows = layout.rooms
    .map(
      (r) => `
      <tr>
        <td>${r.name}</td>
        <td>${r.widthM.toFixed(2)} m × ${r.lengthM.toFixed(2)} m</td>
        <td>${r.areaM2.toFixed(1)} m²</td>
        <td>${r.builderDimLabel}</td>
      </tr>`
    )
    .join('');

  container.innerHTML = `
    <section>
      <h3>1. Architectural Inconsistencies Identified</h3>
      ${incHtml}
    </section>
    <section>
      <h3>2. Documented Structural Assumptions (Not Annotated on 2D Plan)</h3>
      ${assumpHtml}
    </section>
    <section>
      <h3>3. Room Schedule (Meters & Builder Reference)</h3>
      <table class="audit-table">
        <thead>
          <tr><th>Space</th><th>CAD Dimensions (m)</th><th>Area</th><th>Builder Label</th></tr>
        </thead>
        <tbody>${roomRows}</tbody>
      </table>
    </section>
  `;
}
