// Move / resize the cluster. Click "Edit layout" (top right), then drag the
// cluster to move it and drag the red dot at its corner to resize.
// Position and size are remembered in localStorage when available.
(() => {
    const KEY = 'demon-speedometer-layout';
    const MIN_WIDTH = 260;

    const dash = document.getElementById('dash');
    const handle = document.getElementById('resizeHandle');
    const toggle = document.getElementById('layoutToggle');
    const reset = document.getElementById('layoutReset');

    let layout = null; // { left, top, width } in px

    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

    function apply() {
        const maxW = Math.max(MIN_WIDTH, innerWidth);
        layout.width = clamp(layout.width, MIN_WIDTH, maxW);
        const h = dash.getBoundingClientRect().height || layout.width * 0.41;
        // keep at least part of the cluster on screen
        layout.left = clamp(layout.left, -layout.width + 60, innerWidth - 60);
        layout.top = clamp(layout.top, 0, Math.max(0, innerHeight - 40));
        dash.style.transform = 'none';
        dash.style.bottom = 'auto';
        dash.style.width = layout.width + 'px';
        dash.style.left = layout.left + 'px';
        dash.style.top = layout.top + 'px';
    }

    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch (e) {}
    }

    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY));
            if (saved && isFinite(saved.left) && isFinite(saved.top) && isFinite(saved.width)) return saved;
        } catch (e) {}
        return null;
    }

    function useDefault() {
        // Clear inline overrides so the CSS default (bottom-centre) applies, then read it back
        dash.style.cssText = '';
        const r = dash.getBoundingClientRect();
        layout = { left: r.left, top: r.top, width: r.width };
    }

    function init() {
        const saved = load();
        if (saved) { layout = saved; apply(); }
        else { dash.style.cssText = ''; } // untouched default until the user edits
    }

    function ensureLayout() {
        if (!layout) useDefault();
    }

    function setEditing(on) {
        if (on) ensureLayout();
        dash.classList.toggle('editing', on);
        toggle.setAttribute('aria-pressed', on);
        toggle.innerHTML = on ? '&#10003; Done' : '&#10021; Edit layout';
        reset.hidden = !on;
        if (on) apply(); else save();
    }

    toggle.addEventListener('click', () => setEditing(!dash.classList.contains('editing')));

    reset.addEventListener('click', () => {
        try { localStorage.removeItem(KEY); } catch (e) {}
        layout = null;
        dash.style.cssText = '';
        useDefault();
        apply();
    });

    // --- drag to move ---
    let drag = null;
    dash.addEventListener('pointerdown', e => {
        if (!dash.classList.contains('editing') || e.target === handle) return;
        drag = { x: e.clientX, y: e.clientY, left: layout.left, top: layout.top };
        dash.setPointerCapture(e.pointerId);
        e.preventDefault();
    });
    dash.addEventListener('pointermove', e => {
        if (!drag) return;
        layout.left = drag.left + e.clientX - drag.x;
        layout.top = drag.top + e.clientY - drag.y;
        apply();
    });
    const endDrag = () => { if (drag) { drag = null; save(); } };
    dash.addEventListener('pointerup', endDrag);
    dash.addEventListener('pointercancel', endDrag);

    // --- drag corner to resize (keeps aspect ratio; top-left stays put) ---
    let size = null;
    handle.addEventListener('pointerdown', e => {
        size = { x: e.clientX, width: layout.width };
        handle.setPointerCapture(e.pointerId);
        e.preventDefault();
        e.stopPropagation();
    });
    handle.addEventListener('pointermove', e => {
        if (!size) return;
        layout.width = size.width + (e.clientX - size.x);
        apply();
    });
    const endSize = () => { if (size) { size = null; save(); } };
    handle.addEventListener('pointerup', endSize);
    handle.addEventListener('pointercancel', endSize);

    // Mouse wheel over the cluster while editing also resizes
    dash.addEventListener('wheel', e => {
        if (!dash.classList.contains('editing')) return;
        e.preventDefault();
        layout.width *= e.deltaY < 0 ? 1.05 : 0.95;
        apply();
        save();
    }, { passive: false });

    addEventListener('resize', () => { if (layout) apply(); });

    init();
})();
