// The four drop-downs above the card. Changing any of them starts a fresh deck (see App).

export default function Settings({ settings, onChange }) {
  const field = key => ({ id: key, value: settings[key], onChange: e => onChange(key, e.target.value) });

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
          <option value="fr-en">French → English</option>
          <option value="en-fr">English → French</option>
        </select>
      </label>

      <label className="f">
        Top verbs
        <select {...field('tier')}>
          <option value="100">100</option>
          <option value="500">500</option>
          <option value="1000">1000</option>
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
    </div>
  );
}
