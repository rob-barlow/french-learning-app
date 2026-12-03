// The drop-downs above the card (plus tense tick-boxes in conjugation mode). Changing any of them starts a fresh deck (see App).

import language from '@language';

export default function Settings({ settings, onChange }) {
  const field = key => ({ id: key, value: settings[key], onChange: e => onChange(key, e.target.value) });

  const allKeys = language.tenses.map(t => t.key);
  const selected = settings.tenses ?? allKeys;
  function toggleTense(key) {
    const next = selected.includes(key) ? selected.filter(k => k !== key) : allKeys.filter(k => k === key || selected.includes(k));
    onChange('tenses', next.length === allKeys.length ? null : next);
  }

  return (
    <div className="settings">
      <label className="f">
        Mode
        <select {...field('mode')}>
          <option value="meaning">Meaning</option>
          <option value="conj">Conjugation</option>
        </select>
      </label>

      {/* Direction only applies to meaning questions; display:none keeps the grid layout identical. */}
      <label className={settings.mode === 'conj' ? 'f hidden' : 'f'} id="dirWrap">
        Direction
        <select {...field('dir')}>
          <option value="fr-en">{`${language.name} → English`}</option>
          <option value="en-fr">{`English → ${language.name}`}</option>
        </select>
      </label>

      <label className="f">
        Top verbs
        <select {...field('tier')}>
          {language.tiers.map(n => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>

      <label className="f">
        Practise
        <select {...field('pile')}>
          <option value="all">All verbs</option>
          <option value="notmastered">Not mastered</option>
          <option value="dont">Don't know</option>
          <option value="sometimes">Know sometimes</option>
          <option value="always">Know every time</option>
        </select>
      </label>

      {/* Conjugation only: which tenses to be asked about. At least one stays ticked. */}
      {settings.mode === 'conj' && (
        <fieldset className="tenses">
          <legend>Tenses</legend>
          {language.tenses.map(({ key, label }) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={selected.includes(key)}
                disabled={selected.length === 1 && selected.includes(key)}
                onChange={() => toggleTense(key)}
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
