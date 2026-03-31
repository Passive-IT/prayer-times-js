import type { PrayerTimes, Prayer } from 'prayer-times-js';
import { getCurrentPrayer } from 'prayer-times-js';
import { useMemo } from 'preact/hooks';

interface Props {
  times: PrayerTimes;
  date: Date;
}

const PRAYERS: { key: Prayer; label: string }[] = [
  { key: 'fajr', label: 'Fajr' },
  { key: 'sunrise', label: 'Sunrise' },
  { key: 'dhuhr', label: 'Dhuhr' },
  { key: 'asr', label: 'Asr' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isha' },
];

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

function isToday(date: Date): boolean {
  const now = new Date();
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
}

export function PrayerTable({ times, date }: Props) {
  const current = useMemo(() => (isToday(date) ? getCurrentPrayer(times) : null), [times, date]);

  return (
    <div class="prayer-table-wrapper">
      <h2>Prayer Times</h2>
      <table class="prayer-table">
        <thead>
          <tr>
            <th>Prayer</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {PRAYERS.map(({ key, label }) => (
            <tr key={key} class={current === key ? 'active' : ''}>
              <td>{label}</td>
              <td>{formatTime(times[key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {current && (
        <p class="current-prayer">
          Current prayer: <strong>{PRAYERS.find((p) => p.key === current)?.label}</strong>
        </p>
      )}
    </div>
  );
}
