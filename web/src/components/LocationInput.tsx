import { useCallback } from 'preact/hooks';
import type { Coordinates } from 'prayer-times-js';

interface Props {
  coords: Coordinates;
  onChange: (coords: Coordinates) => void;
}

export function LocationInput({ coords, onChange }: Props) {
  const handleLat = useCallback(
    (e: Event) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      if (!isNaN(val) && val >= -90 && val <= 90) {
        onChange({ ...coords, latitude: val });
      }
    },
    [coords, onChange],
  );

  const handleLng = useCallback(
    (e: Event) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      if (!isNaN(val) && val >= -180 && val <= 180) {
        onChange({ ...coords, longitude: val });
      }
    },
    [coords, onChange],
  );

  return (
    <fieldset class="location-input">
      <legend>Location</legend>
      <div class="field-row">
        <div class="field">
          <label for="latitude">Latitude</label>
          <input
            id="latitude"
            type="number"
            min={-90}
            max={90}
            step="0.0001"
            value={coords.latitude}
            onInput={handleLat}
          />
        </div>
        <div class="field">
          <label for="longitude">Longitude</label>
          <input
            id="longitude"
            type="number"
            min={-180}
            max={180}
            step="0.0001"
            value={coords.longitude}
            onInput={handleLng}
          />
        </div>
      </div>
    </fieldset>
  );
}
