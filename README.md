# Demon Speedometer Dashboard

A Dodge Demon–style instrument cluster built on the original speedometer template: red-needle tachometer, speedometer, digital speed, gear, fuel/health bars, turn signals, headlight, seatbelt and engine lights, and an odometer. Same `set*()` API as the template, no dependencies, and it still works as a transparent overlay.

**Preview:** open `index.html?demo` for a simulated drive (press `M` to cycle KMH/MPH/Knots, `H` to cycle headlights). Without `?demo` nothing moves until you call the functions below. `demo.js` is preview-only and can be deleted along with its `<script>` tag.

## Moving and resizing

Click the three-dot button in the top-left corner of the cluster. **Reset** and **Done** appear centred above it. Drag the cluster to move it, drag the red dot at its bottom-right corner (or use the mouse wheel) to resize, then click **Done**. The **R / G / B sliders** above the buttons change the accent colour (needles, redline, wordmark, buttons) live. **Reset** restores the default bottom-centre position and the default red. The layout and colour are saved in `localStorage`. Low-fuel, low-health and seatbelt warnings always stay red. To remove the button, delete `#layoutToggle`, `#editActions`, `.resize-handle` and the `layout.js` script tag from `index.html`.

## Customising

- **Size / position:** `--dash-width` and the `left` / `bottom` rules on `main.speedometer` in `styles.css`.
- **Tach range and redline, low-fuel / low-health thresholds:** `CONFIG` at the top of `script.js`.
- **Speedometer scale per unit:** `SPEED_MODES` in `script.js`.
- **Colours:** the default accent is `DEFAULT_COLOR` in `layout.js` (plus the `:root` variables at the top of `styles.css`).

## Functions Documentation

#### `setEngine(state)`
Updates the display of the engine state.
- **Parameters:**
  - `state` (boolean): If true, the engine is on; otherwise, it is off.

#### `setSpeed(speed)`
Updates the speed needle and digital readout based on the current speed mode.
- **Parameters:**
  - `speed` (number): The speed value in meters per second (m/s).

#### `setRPM(rpm)`
Updates the RPM (Revolutions Per Minute) display.
- **Parameters:**
  - `rpm` (number): Engine speed from 0 to 1, mapped onto the tach scale (default 0–8,000 RPM; redline starts at 6,500).

#### `setFuel(fuel)`
Updates the fuel level display as a percentage.
- **Parameters:**
  - `fuel` (number): The fuel level (0 to 1).

#### `setHealth(health)`
Updates the vehicle health display as a percentage.
- **Parameters:**
  - `health` (number): The vehicle health level (0 to 1).

#### `setGear(gear)`
Updates the current gear display.
- **Parameters:**
  - `gear` (string|number): The current gear to display (0 represents neutral/reverse).

#### `setHeadlights(state)`
Updates the headlights status display.
- **Parameters:**
  - `state` (number): The headlight state (0: Off, 1: On, 2: High Beam).

#### `setLeftIndicator(state)`
Sets the state of the left turn indicator and updates the display.
- **Parameters:**
  - `state` (boolean): If true, turns the left indicator on; otherwise, turns it off.

#### `setRightIndicator(state)`
Sets the state of the right turn indicator and updates the display.
- **Parameters:**
  - `state` (boolean): If true, turns the right indicator on; otherwise, turns it off.

#### `setSeatbelts(state)`
Updates the seatbelt status display.
- **Parameters:**
  - `state` (boolean): If true, indicates seatbelts are fastened; otherwise, indicates they are not.

#### `setSpeedMode(mode)`
Sets the speed display mode, rebuilds the speedometer scale and re-applies the current speed.
- **Parameters:**
  - `mode` (number): The speed mode to set (0: KMH, 1: MPH, 2: Knots).

#### `setOdometer(distance)`
Sets the Odometer value of the Speedometer.
- **Parameters:**
  - `distance` (number): The distance in miles.

## Usage

1. Include the script in your HTML file:
   ```html
   <script src="script.js"></script>
   ```

2. Call the appropriate functions to update the dashboard:
   ```javascript
   setEngine(true);
   setSpeed(25); // 25 m/s
   setRPM(0.31); // 0–1 of the tach scale (about 2,500 RPM)
   setFuel(0.75); // 75% fuel
   setHealth(0.9); // 90% health
   setGear(3);
   setHeadlights(1); // Turn on headlights
   setLeftIndicator(true); // Turn on left indicator
   setSeatbelts(true); // Seatbelts fastened
   setSpeedMode(1); // Set to MPH
   setOdometer(123.4); // 123.4 Miles
   ```

## Dependencies

- Modern web browser with JavaScript enabled (inline SVG, no web fonts, so it works under the included `_headers` CSP)
- No external dependencies required
