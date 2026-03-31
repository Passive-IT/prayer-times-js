import { useState, useCallback, useMemo } from 'preact/hooks';
import {
  getPrayerTimes,
  getQiblaDirection,
  type Coordinates,
  type CalculationMethod,
  type Madhab,
} from 'prayer-times-js';
import { LocationInput } from './components/LocationInput';
import { MethodSelect } from './components/MethodSelect';
import { PrayerTable } from './components/PrayerTable';
import { QiblaCompass } from './components/QiblaCompass';
import { CopyInstall } from './components/CopyInstall';
import { ThemeToggle } from './components/ThemeToggle';

const DEFAULT_COORDS: Coordinates = { latitude: 21.4225, longitude: 39.8262 };

export function App() {
  const [coords, setCoords] = useState<Coordinates>(DEFAULT_COORDS);
  const [method, setMethod] = useState<CalculationMethod>('mwl');
  const [madhab, setMadhab] = useState<Madhab>('shafii');
  const [date, setDate] = useState(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });
  const [dark, setDark] = useState(false);

  const selectedDate = useMemo(() => {
    const [y, m, d] = date.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [date]);

  const prayerTimes = useMemo(
    () => getPrayerTimes(coords, selectedDate, { method, madhab }),
    [coords, selectedDate, method, madhab],
  );

  const qibla = useMemo(() => getQiblaDirection(coords), [coords]);

  const handleDateChange = useCallback((e: Event) => {
    setDate((e.target as HTMLInputElement).value);
  }, []);

  return (
    <div class={`app ${dark ? 'dark' : 'light'}`}>
      <header class="header">
        <div class="header-top">
          <h1 class="title">Prayer Times Calculator</h1>
          <ThemeToggle dark={dark} onToggle={() => setDark((d) => !d)} />
        </div>
        <p class="subtitle">
          Powered by <strong>prayer-times-js</strong> — zero-dependency TypeScript library
        </p>
      </header>

      <main class="main">
        <section class="controls">
          <LocationInput coords={coords} onChange={setCoords} />
          <MethodSelect
            method={method}
            madhab={madhab}
            onMethodChange={setMethod}
            onMadhabChange={setMadhab}
          />
          <div class="date-picker">
            <label for="date-input">Date</label>
            <input
              id="date-input"
              type="date"
              value={date}
              onInput={handleDateChange}
            />
          </div>
        </section>

        <section class="results">
          <PrayerTable times={prayerTimes} date={selectedDate} />
          <QiblaCompass bearing={qibla} />
        </section>

        <CopyInstall />
      </main>

      <footer class="footer">
        <a
          href="https://github.com/nicholasIT/prayer-times-js"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        {' | '}
        <a
          href="https://www.npmjs.com/package/prayer-times-js"
          target="_blank"
          rel="noopener noreferrer"
        >
          npm
        </a>
      </footer>
    </div>
  );
}
