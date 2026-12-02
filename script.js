// ---------------------------------------------------------------------------
// Demon-style speedometer
// Public API is unchanged from the template: setEngine, setSpeed, setRPM,
// setFuel, setHealth, setGear, setHeadlights, setLeftIndicator,
// setRightIndicator, setSeatbelts, setSpeedMode, setOdometer.
// ---------------------------------------------------------------------------

const CONFIG = {
    rpmMax: 8,
    rpmRedline: 6.5,
    lowFuel: 0.15,
    lowHealth: 0.25,
    barWidth: 126,
};

const SPEED_MODES = [
    { unit: 'KMH',   factor: 3.6,      max: 320, major: 40, minor: 20 },
    { unit: 'MPH',   factor: 2.236936, max: 200, major: 20, minor: 10 },
    { unit: 'KNOTS', factor: 1.943844, max: 180, major: 20, minor: 10 },
];

const SWEEP_START = -135;
const SWEEP = 270;
const SVG_NS = 'http://www.w3.org/2000/svg';

let elements = {};
let speedMode = 1;
let indicators = 0;
let lastSpeed = 0;

const dials = {
    rpm:   { cur: 0, target: 0, node: null },
    speed: { cur: 0, target: 0, node: null },
};
let animFrame = null;

// ---------- helpers ----------

const clamp01 = n => Math.min(1, Math.max(0, Number(n) || 0));

const polar = (r, deg) => {
    const a = deg * Math.PI / 180;
    return [r * Math.sin(a), -r * Math.cos(a)];
};

function make(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (text !== undefined) node.textContent = text;
    return node;
}

function buildScale(group, { max, major, minor, redFrom }) {
    group.replaceChildren();
    const steps = Math.round(max / minor);
    for (let i = 0; i <= steps; i++) {
        const v = i * minor;
        const isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-6;
        const red = redFrom != null && v >= redFrom - 1e-6;
        const deg = SWEEP_START + SWEEP * v / max;

        const [x1, y1] = polar(150, deg);
        const [x2, y2] = polar(isMajor ? 130 : 141, deg);
        group.appendChild(make('line', {
            x1, y1, x2, y2,
            class: `tick ${isMajor ? 'major' : 'minor'}${red ? ' red' : ''}`,
        }));

        if (isMajor) {
            const [lx, ly] = polar(105, deg);
            group.appendChild(make('text', {
                x: lx, y: ly, dy: '.35em',
                class: `tick-label${red ? ' red' : ''}`,
            }, v));
        }
    }
}

function buildRedZone(path) {
    const from = SWEEP_START + SWEEP * CONFIG.rpmRedline / CONFIG.rpmMax;
    const [x0, y0] = polar(153, from);
    const [x1, y1] = polar(153, SWEEP_START + SWEEP);
    path.setAttribute('d', `M${x0} ${y0} A153 153 0 0 1 ${x1} ${y1}`);
}

function moveDial(name, fraction) {
    dials[name].target = clamp01(fraction);
    if (!animFrame) animFrame = requestAnimationFrame(stepDials);
}

function stepDials() {
    let moving = false;
    for (const name in dials) {
        const d = dials[name];
        const diff = d.target - d.cur;
        if (Math.abs(diff) < 0.0005) {
            d.cur = d.target;
        } else {
            d.cur += diff * 0.22;
            moving = true;
        }
        d.node.setAttribute('transform', `rotate(${SWEEP_START + SWEEP * d.cur})`);
    }
    animFrame = moving ? requestAnimationFrame(stepDials) : null;
}

// ---------- public API ----------

function setEngine(state) {
    elements.engine.classList.toggle('on', !!state);
    elements.dash.classList.toggle('engine-off', !state);
}

function setSpeed(speed) {
    lastSpeed = Number(speed) || 0;
    const mode = SPEED_MODES[speedMode] || SPEED_MODES[0];
    const converted = Math.abs(lastSpeed) * mode.factor;
    elements.speed.textContent = Math.round(converted);
    elements.speedUnit.textContent = mode.unit;
    moveDial('speed', converted / mode.max);
}

function setRPM(rpm) {
    const fraction = clamp01(rpm);
    moveDial('rpm', fraction);
    elements.dash.classList.toggle('redline', fraction * CONFIG.rpmMax >= CONFIG.rpmRedline);
}

function setFuel(fuel) {
    const f = clamp01(fuel);
    elements.fuel.setAttribute('width', CONFIG.barWidth * f);
    elements.fuel.classList.toggle('low', f < CONFIG.lowFuel);
}

function setHealth(health) {
    const h = clamp01(health);
    elements.health.setAttribute('width', CONFIG.barWidth * h);
    elements.health.classList.toggle('low', h < CONFIG.lowHealth);
}

function setGear(gear) {
    const raw = String(gear ?? '').trim().toUpperCase();
    if (raw === '-1' || raw === 'R' || raw === 'REV' || raw === 'REVERSE') {
        elements.gear.textContent = 'R';
    } else if (raw === '0' || raw === '' || raw === 'N' || raw === 'NEUTRAL') {
        elements.gear.textContent = 'N';
    } else {
        elements.gear.textContent = raw;
    }
}

function setHeadlights(state) {
    const mode = Number(state) || 0;
    const active = mode === 1 || mode === 2;
    elements.headlights.classList.toggle('on', mode === 1);
    elements.headlights.classList.toggle('high', mode === 2);
    elements.dash.classList.toggle('headlights-on', active);
}

function renderIndicators() {
    elements.indicatorLeft.classList.toggle('on', !!(indicators & 0b01));
    elements.indicatorRight.classList.toggle('on', !!(indicators & 0b10));
}

function setLeftIndicator(state) {
    indicators = (indicators & 0b10) | (state ? 0b01 : 0b00);
    renderIndicators();
}

function setRightIndicator(state) {
    indicators = (indicators & 0b01) | (state ? 0b10 : 0b00);
    renderIndicators();
}

function setSeatbelts(state) {
    elements.seatbelts.classList.toggle('on', !!state);
}

function setSpeedMode(mode) {
    speedMode = SPEED_MODES[mode] ? mode : 0;
    const m = SPEED_MODES[speedMode];
    buildScale(elements.speedTicks, { max: m.max, major: m.major, minor: m.minor });
    setSpeed(lastSpeed);
}

function setOdometer(distance) {
    elements.odometer.textContent = (Number(distance) || 0).toFixed(1) + ' MI';
}

// ---------- Center console audio deck (HTML5 Audio + Spotify embed) ----------

function toSpotifyEmbedUrl(input) {
    const text = String(input || '').trim();
    if (!text) return null;

    const uriMatch = text.match(/^spotify:(track|playlist|album|episode|show):([A-Za-z0-9]+)/i);
    if (uriMatch) {
        return `https://open.spotify.com/embed/${uriMatch[1].toLowerCase()}/${uriMatch[2]}?utm_source=generator&theme=0`;
    }

    try {
        const url = new URL(text);
        if (url.hostname.includes('spotify.com')) {
            const parts = url.pathname.split('/').filter(Boolean);
            const intlIndex = parts.findIndex(p => p.startsWith('intl-'));
            const cleanParts = intlIndex >= 0 ? parts.slice(intlIndex + 1) : parts;
            const type = cleanParts[0];
            const id = cleanParts[1];
            if (['track', 'playlist', 'album', 'episode', 'show'].includes(type) && id) {
                return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
            }
        }
    } catch (e) {}

    return null;
}

function isDirectAudioUrl(input) {
    const text = String(input || '').trim();
    if (!text) return false;
    try {
        const url = new URL(text);
        if (!['http:', 'https:'].includes(url.protocol)) return false;
        if (url.hostname.includes('spotify.com')) return false;
        return /\.(mp3|ogg|wav|m4a|aac|flac|webm)(\?.*)?$/i.test(url.pathname) ||
               /stream|radio|audio|icecast|shoutcast/i.test(url.href);
    } catch (e) {
        return false;
    }
}

function initConsoleAudio() {
    const toggleBtn = document.getElementById('consoleToggle');
    const closeBtn = document.getElementById('consoleClose');
    const drawer = document.getElementById('consoleDrawer');
    const form = document.getElementById('audioForm');
    const input = document.getElementById('audioInput');
    const status = document.getElementById('audioStatus');
    const playPauseBtn = document.getElementById('btnPlayPause');
    const stopBtn = document.getElementById('btnStop');
    const volumeSlider = document.getElementById('volumeSlider');
    const volumeValue = document.getElementById('volumeValue');
    const spotifyWrap = document.getElementById('spotifyEmbedWrap');
    const spotifyEmbed = document.getElementById('spotifyEmbed');
    const audio = document.getElementById('deckAudio');

    if (!toggleBtn || !drawer || !audio) return;

    let activeSourceType = 'none'; // 'audio' | 'spotify' | 'none'

    function syncVolume() {
        const pct = Math.min(100, Math.max(0, Number(volumeSlider ? volumeSlider.value : 75) || 0));
        audio.volume = pct / 100;
        if (volumeValue) volumeValue.textContent = `${pct}%`;
    }

    function syncPlayPauseLabel() {
        if (!playPauseBtn) return;
        const isPlaying = activeSourceType === 'audio' && !audio.paused;
        playPauseBtn.textContent = isPlaying ? 'Pause' : 'Play';
        playPauseBtn.classList.toggle('active', isPlaying);
    }

    function setOpen(open) {
        drawer.hidden = !open;
        toggleBtn.setAttribute('aria-expanded', String(open));
        toggleBtn.textContent = '^';
    }

    syncVolume();

    toggleBtn.addEventListener('click', () => {
        setOpen(drawer.hidden);
        if (!drawer.hidden && input) {
            setTimeout(() => input.focus(), 40);
        }
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', () => setOpen(false));
    }

    if (volumeSlider) {
        volumeSlider.addEventListener('input', syncVolume);
    }

    if (playPauseBtn) {
        playPauseBtn.addEventListener('click', async () => {
            if (activeSourceType === 'audio' && audio.src) {
                if (audio.paused) {
                    try {
                        await audio.play();
                        status.textContent = 'Playing audio stream.';
                    } catch (err) {
                        status.textContent = 'Playback blocked by browser/CEF or stream URL failed.';
                    }
                } else {
                    audio.pause();
                    status.textContent = 'Paused.';
                }
                syncPlayPauseLabel();
            } else if (activeSourceType === 'spotify') {
                status.textContent = 'Use the Play/Pause button directly inside the Spotify card below.';
            } else {
                status.textContent = 'Load a direct audio (.mp3/.ogg/stream) URL first to control Play/Pause/Stop/Volume.';
            }
        });
    }

    if (stopBtn) {
        stopBtn.addEventListener('click', () => {
            if (activeSourceType === 'audio') {
                audio.pause();
                audio.currentTime = 0;
                status.textContent = 'Stopped.';
            } else if (activeSourceType === 'spotify' && spotifyEmbed) {
                const current = spotifyEmbed.src;
                spotifyEmbed.src = 'about:blank';
                setTimeout(() => { spotifyEmbed.src = current; }, 50);
                status.textContent = 'Spotify embed reset.';
            } else {
                status.textContent = 'Nothing playing.';
            }
            syncPlayPauseLabel();
        });
    }

    audio.addEventListener('play', syncPlayPauseLabel);
    audio.addEventListener('pause', syncPlayPauseLabel);
    audio.addEventListener('ended', () => {
        audio.currentTime = 0;
        syncPlayPauseLabel();
        status.textContent = 'Finished.';
    });
    audio.addEventListener('error', () => {
        syncPlayPauseLabel();
        status.textContent = 'Could not play audio URL (check CORS or direct audio link).';
    });

    if (form && input && status) {
        form.addEventListener('submit', async e => {
            e.preventDefault();
            const raw = input.value.trim();
            if (!raw) {
                status.textContent = 'Enter a direct audio (.mp3/.ogg/stream) URL or paste a Spotify link.';
                return;
            }

            const spotifyUrl = toSpotifyEmbedUrl(raw);
            if (spotifyUrl && spotifyEmbed && spotifyWrap) {
                audio.pause();
                audio.removeAttribute('src');
                audio.load();
                activeSourceType = 'spotify';
                spotifyWrap.hidden = false;
                spotifyEmbed.src = spotifyUrl;
                syncPlayPauseLabel();
                status.textContent = 'Spotify embed loaded (note: Spotify embeds only play 30s previews unless logged into Spotify in CEF).';
                return;
            }

            if (isDirectAudioUrl(raw)) {
                if (spotifyWrap) spotifyWrap.hidden = true;
                activeSourceType = 'audio';
                audio.src = raw;
                syncVolume();
                try {
                    await audio.play();
                    status.textContent = 'Playing audio stream.';
                } catch (err) {
                    status.textContent = 'Audio loaded. Click Play if autoplay was blocked.';
                }
                syncPlayPauseLabel();
                return;
            }

            status.textContent = 'Paste a direct audio/stream URL (.mp3/.ogg/stream) for full sound & volume control, or a Spotify track/playlist link.';
        });
    }
}

// ---------- startup ----------

function init() {
    const $ = id => document.getElementById(id);
    elements = {
        dash: $('dash'),
        engine: $('engine'),
        speed: $('speed'),
        speedUnit: $('speedUnit'),
        fuel: $('fuel'),
        health: $('health'),
        gear: $('gear'),
        headlights: $('headlights'),
        indicators: $('indicators'),
        indicatorLeft: $('indicatorLeft'),
        indicatorRight: $('indicatorRight'),
        seatbelts: $('seatbelts'),
        odometer: $('odometer'),
        tachTicks: $('tachTicks'),
        speedTicks: $('speedTicks'),
    };
    dials.rpm.node = $('rpmNeedle');
    dials.speed.node = $('speedNeedle');

    buildScale(elements.tachTicks, {
        max: CONFIG.rpmMax, major: 1, minor: 0.5, redFrom: CONFIG.rpmRedline,
    });
    buildRedZone($('tachRed'));

    setSpeedMode(speedMode);
    setEngine(false);
    setRPM(0);
    setFuel(1);
    setHealth(1);
    setGear(0);
    setHeadlights(0);
    setSeatbelts(false);
    setOdometer(0);
    stepDials();
    initConsoleAudio();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
