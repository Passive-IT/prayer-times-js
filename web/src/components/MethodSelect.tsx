import { useCallback } from 'preact/hooks';
import { METHOD_NAMES, type CalculationMethod, type Madhab } from 'prayer-times-js';

interface Props {
  method: CalculationMethod;
  madhab: Madhab;
  onMethodChange: (m: CalculationMethod) => void;
  onMadhabChange: (m: Madhab) => void;
}

const METHODS = Object.keys(METHOD_NAMES) as CalculationMethod[];

export function MethodSelect({ method, madhab, onMethodChange, onMadhabChange }: Props) {
  const handleMethod = useCallback(
    (e: Event) => onMethodChange((e.target as HTMLSelectElement).value as CalculationMethod),
    [onMethodChange],
  );

  const handleMadhab = useCallback(
    (e: Event) => onMadhabChange((e.target as HTMLInputElement).checked ? 'hanafi' : 'shafii'),
    [onMadhabChange],
  );

  return (
    <fieldset class="method-select">
      <legend>Calculation</legend>
      <div class="field">
        <label for="method">Method</label>
        <select id="method" value={method} onChange={handleMethod}>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {METHOD_NAMES[m]}
            </option>
          ))}
        </select>
      </div>
      <div class="field toggle-row">
        <label for="madhab-toggle">Hanafi Asr</label>
        <input
          id="madhab-toggle"
          type="checkbox"
          checked={madhab === 'hanafi'}
          onChange={handleMadhab}
        />
      </div>
    </fieldset>
  );
}
