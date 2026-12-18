// The control for one assumption's level or value (the reform page's editors).
import { useId, useState } from 'react';
import { useView } from '../app/context.tsx';
import { outOfRange, type Choice } from '../engine/rescale.ts';
import { levelText } from '../lib/format.ts';
import type { Level, RegisterEntry } from '../types/results.ts';
import { Button } from './ds/Button.tsx';
import { Input } from './ds/Input.tsx';

/** Low / middle / high for one register entry, plus a number box when any value is allowed. */
export function LevelControl({ entry, accepts }: { entry: RegisterEntry; accepts: 'exact' | 'interpolated' | 'levels_only' }) {
  const { view, update } = useView();
  const name = useId();
  const choice: Choice | undefined = view.settings[entry.id];
  const current: Level | null = choice === undefined ? 'mid' : 'level' in choice ? choice.level : null;
  const chosen = choice && 'value' in choice ? String(choice.value) : '';
  const [draft, setDraft] = useState(chosen);
  const [refused, setRefused] = useState<string | null>(null);
  // a reset elsewhere (Reset to defaults, Reset to default assumptions) clears a value that was applied
  const [shown, setShown] = useState(chosen);
  if (shown !== chosen) {
    setShown(chosen);
    setDraft(chosen);
  }
  const set = (c: Choice | null) => {
    const next = { ...view.settings };
    if (c === null || ('level' in c && c.level === 'mid')) delete next[entry.id];
    else next[entry.id] = c;
    update({ settings: next });
  };
  const fixed = ['low', 'mid', 'high'].every((lv) => JSON.stringify(entry[lv as Level]) === JSON.stringify(entry.mid));
  return (
    <fieldset className="level-control">
      <legend className="sr-only">{entry.label}</legend>
      {!fixed && (
        <div className="segmented" role="radiogroup" aria-label={`${entry.label}: assumption level`}>
          {(['low', 'mid', 'high'] as Level[]).map((lv) => (
            <label key={lv} className={current === lv ? 'segment segment-on' : 'segment'}>
              <input
                type="radio"
                name={name}
                value={lv}
                aria-label={`${entry.label}: ${lv === 'mid' ? 'middle' : lv}, ${levelText(entry, lv)}`}
                checked={current === lv}
                onChange={() => set({ level: lv })}
              />
              <span className="segment-level">{lv === 'mid' ? 'middle' : lv}</span>
              <span className="segment-text">{levelText(entry, lv)}</span>
            </label>
          ))}
        </div>
      )}
      {fixed && <p className="small muted">Fixed at {levelText(entry, 'mid')} (no low or high in the register).</p>}
      {accepts !== 'levels_only' && typeof entry.mid === 'number' && (
        <form
          className="value-form"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(draft);
            if (draft.trim() === '' || !Number.isFinite(n)) return;
            const why = outOfRange(entry, n);
            setRefused(why && `Type a value ${why}.`);
            if (!why) set({ value: n });
          }}
        >
          <Input
            label={`Or type a value${accepts === 'interpolated' ? ' (between low and high)' : ''}`}
            helper={entry.unit}
            error={refused ?? undefined}
            type="number"
            step="any"
            inputMode="decimal"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setRefused(null);
            }}
          />
          <Button type="submit" variant="outline" size="sm">
            Use this value
          </Button>
          {choice && 'value' in choice && (
            <Button variant="ghost" size="sm" onClick={() => set(null)}>
              Clear
            </Button>
          )}
        </form>
      )}
    </fieldset>
  );
}
