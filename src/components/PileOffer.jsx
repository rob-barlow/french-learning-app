// After a correct answer, offers a checkbox to promote the verb to the next pile.
// Nothing is promoted unless the user ticks it, and unticking puts the verb back where it was.

const NEXT_PILE = { dont: 'sometimes', sometimes: 'always' }; // a verb with no pile goes straight to 'always'

export default function PileOffer({ verb, prev, setPile }) {
  if (prev === 'always') return null; // already mastered, nothing to offer
  const target = prev ? NEXT_PILE[prev] : 'always';

  function onChange(e) {
    if (e.target.checked) setPile(verb, target);
    else setPile(verb, prev ?? null); // back to the previous pile, or unsorted
  }

  return (
    <label className="pilecheck">
      <input type="checkbox" onChange={onChange} />
      {target === 'always' ? ' I know it every time' : ' Move to Know sometimes'}
    </label>
  );
}
