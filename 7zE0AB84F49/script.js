// ---------------------------------------------------------------------------
// Demon-style speedometer
// Public API is unchanged from the template: setEngine, setSpeed, setRPM,
// setFuel, setHealth, setGear, setHeadlights, setLeftIndicator,
// setRightIndicator, setSeatbelts, setSpeedMode, setOdometer.
// ---------------------------------------------------------------------------

const CONFIG = {
    rpmMax: 8,        // tach scale in x1000 RPM. setRPM(0..1) maps onto 0..rpmMax
    rpmRedline: 6.5,  // where the red zone starts (x1000 RPM)
    lowFuel: 0.15,    // fuel bar turns red/blinks below this
    lowHealth: 0.25,  // health bar turns red/blinks below this
    barWidth: 126,    // must match the bar <rect> width in index.html
};

// Indexed by the mode numbers used by setSpeedMode (0: KMH, 1: MPH, 2: Knots)
const SPEED_MODES = [
    { unit: 'KMH',   factor: 3.6,      max: 320, major: 40, minor: 20 },
    { unit: 'MPH',   factor: 2.236936, max: 200, major: 20, minor: 10 },
    { unit: 'KNOTS', factor: 1.943844, max: 180, major: 20, minor: 10 },
];

const SWEEP_START = -135; // needle angle at 0 (0° = straight up)
const SWEEP = 270;        // total needle travel in degrees
const SVG_NS = 'http://www.w3.org/2000/svg';

let elements = {};
let speedMode = 1;
let indicators = 0;
let lastSpeed = 0; // m/s, kept so the needle can be re-scaled when the unit changes

// Needles ease toward their target for a smooth sweep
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

const onOrOff = state => state ? 'On' : 'Off';

// ---------- public API ----------

/**
 * Updates the engine state. Dims the cluster and greys the engine light when off.
 * @param {boolean} state If true, the engine is on; otherwise, it is off.
 */
function setEngine(state) {
    elements.engine.classList.toggle('on', !!state);
    elements.dash.classList.toggle('engine-off', !state);
}

/**
 * Updates the speed needle and digital readout based on the current speed mode.
 * @param {number} speed - The speed value in meters per second (m/s).
 */
function setSpeed(speed) {
    lastSpeed = Number(speed) || 0;
    const mode = SPEED_MODES[speedMode] || SPEED_MODES[0];
    const converted = lastSpeed * mode.factor;
    elements.speed.textContent = Math.round(converted);
    elements.speedUnit.textContent = mode.unit;
    moveDial('speed', converted / mode.max);
}

/**
 * Updates the tachometer.
 * @param {number} rpm - Engine speed from 0 (stopped) to 1 (top of the tach scale).
 */
function setRPM(rpm) {
    const fraction = clamp01(rpm);
    moveDial('rpm', fraction);
    elements.dash.classList.toggle('redline', fraction * CONFIG.rpmMax >= CONFIG.rpmRedline);
}

/**
 * Updates the fuel bar.
 * @param {number} fuel - The fuel level (0 to 1).
 */
function setFuel(fuel) {
    const f = clamp01(fuel);
    elements.fuel.setAttribute('width', CONFIG.barWidth * f);
    elements.fuel.classList.toggle('low', f < CONFIG.lowFuel);
}

/**
 * Updates the vehicle health bar.
 * @param {number} health - The vehicle health level (0 to 1).
 */
function setHealth(health) {
    const h = clamp01(health);
    elements.health.setAttribute('width', CONFIG.barWidth * h);
    elements.health.classList.toggle('low', h < CONFIG.lowHealth);
}

/**
 * Updates the current gear display.
 * @param {string|number} gear - The gear to display. 0 shows "N"; pass 'R' or 'P' as strings.
 */
function setGear(gear) {
    const g = String(gear);
    elements.gear.textContent = g === '0' ? 'N' : g;
}

/**
 * Updates the headlights indicator.
 * @param {number} state - The headlight state (0: Off, 1: On, 2: High Beam).
 */
function setHeadlights(state) {
    elements.headlights.classList.toggle('on', state === 1);
    elements.headlights.classList.toggle('high', state === 2);
}

function renderIndicators() {
    elements.indicatorLeft.classList.toggle('on', !!(indicators & 0b01));
    elements.indicatorRight.classList.toggle('on', !!(indicators & 0b10));
}

/**
 * Sets the state of the left turn indicator.
 * @param {boolean} state - If true, turns the left indicator on; otherwise, turns it off.
 */
function setLeftIndicator(state) {
    indicators = (indicators & 0b10) | (state ? 0b01 : 0b00);
    renderIndicators();
}

/**
 * Sets the state of the right turn indicator.
 * @param {boolean} state - If true, turns the right indicator on; otherwise, turns it off.
 */
function setRightIndicator(state) {
    indicators = (indicators & 0b01) | (state ? 0b10 : 0b00);
    renderIndicators();
}

/**
 * Updates the seatbelt light (red when not fastened, green when fastened).
 * @param {boolean} state - If true, seatbelts are fastened; otherwise, they are not.
 */
function setSeatbelts(state) {
    elements.seatbelts.classList.toggle('on', !!state);
}

/**
 * Sets the speed display mode. Rebuilds the speedometer scale and re-applies the current speed.
 * @param {number} mode - The speed mode to set (0: KMH, 1: MPH, 2: Knots).
 */
function setSpeedMode(mode) {
    speedMode = SPEED_MODES[mode] ? mode : 0;
    const m = SPEED_MODES[speedMode];
    buildScale(elements.speedTicks, { max: m.max, major: m.major, minor: m.minor });
    setSpeed(lastSpeed);
}

/**
 * Updates the odometer display.
 * @param {number} distance - The distance in miles.
 */
function setOdometer(distance) {
    elements.odometer.textContent = (Number(distance) || 0).toFixed(1) + ' MI';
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

    // Sensible resting state so the cluster is never blank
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
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
