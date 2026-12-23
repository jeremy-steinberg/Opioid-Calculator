(() => {
const medicines = {
  morphine: { name: 'Morphine', factor: 1 },
  buprenorphine: { name: 'Buprenorphine transdermal patch (Norspan)', factor: 2, patch: true },
  codeine: { name: 'Codeine', factor: 0.15 },
  dihydrocodeine: { name: 'Dihydrocodeine modified-release (DHC Continus)', factor: 0.1 },
  fentanyl: { name: 'Fentanyl transdermal patch', factor: 2.4, patch: true },
  methadone: { name: 'Methadone', factor: 4.7 },
  oxycodone: { name: 'Oxycodone', factor: 1.5 },
  tapentadol: { name: 'Tapentadol (oral)', factor: 1 / 3, toFactor: 0.4 },
  tramadol: { name: 'Tramadol', factor: 0.1, toFactor: 0.2 }
};

// The MASCC-ASCO-AAHPM-HPNA-NICSO guideline (2025) agreed oral tramadol to oral morphine at
// 10:1 and oral tapentadol to oral morphine at 3:1, but agreed no ratio the other way, and it
// warns that conversions are not symmetrical. So toFactor keeps the earlier figure for a drug
// used as the target, until Jeremy decides whether to use the new ratios in both directions.
const targetFactor = medicine => medicine.toFactor ?? medicine.factor;

// Methadone is not a fixed ratio: the morphine to methadone ratio rises with the daily
// morphine dose. Bands and the 30 mg/day outpatient cap are bpac BPJ 18 (December 2008),
// Table 2. Below 30 mg oral morphine equivalent a patient is treated as opioid naive.
const METHADONE_CAP = 30;

function methadoneRatio(ome) {
  return ome <= 90 ? 4 : ome <= 300 ? 8 : 12;
}

// Range across other published dose-banded methods, for context only:
// Ripamonti 1998, Mercadante, and Ayonrinde and Bridge 2000, as summarised in
// J Community Hosp Intern Med Perspect. 2012;2(4):19541.
function methadoneRange(ome) {
  const ratios = [
    ome <= 90 ? 4 : ome <= 300 ? 6 : 8,
    ome <= 90 ? 4 : ome <= 300 ? 8 : 12,
    ome <= 100 ? 3 : ome <= 300 ? 5 : ome <= 600 ? 10 : ome <= 800 ? 12 : ome <= 1000 ? 15 : 20
  ];
  const doses = ratios.map(ratio => ome / ratio);
  return [Math.min(...doses), Math.max(...doses)];
}

function unit(medicine) {
  return medicine.patch ? 'micrograms/hour' : 'mg/day';
}

function doseLabel(medicine) {
  return medicine.patch ? 'Total patch delivery rate (micrograms/hour)' : 'Total oral dose in 24 hours (mg/day)';
}

function populate(select, initial) {
  for (const [id, medicine] of Object.entries(medicines)) {
    select.add(new Option(medicine.name, id));
  }
  select.value = initial;
}

const byId = id => document.getElementById(id);
const from = byId('fromOpioid');
const to = byId('toOpioid');
const fromDose = byId('fromDose');
const singleResult = byId('singleResult');
const rows = byId('opioidInputs');
const totalResult = byId('totalMME');

function bindDose(select, input, label, result) {
  label.textContent = doseLabel(medicines[select.value]);
  select.addEventListener('change', () => {
    input.value = '';
    label.textContent = doseLabel(medicines[select.value]);
    result.textContent = '';
  });
  input.addEventListener('input', () => { result.textContent = ''; });
}

populate(from, 'morphine');
populate(to, 'morphine');
bindDose(from, fromDose, byId('fromDoseLabel'), singleResult);
to.addEventListener('change', () => { singleResult.replaceChildren(); });

byId('modeSelection').addEventListener('change', event => {
  const single = event.target.value === 'single';
  byId('singleOpioid').classList.toggle('hidden', !single);
  byId('multipleOpioids').classList.toggle('hidden', single);
});

const format = new Intl.NumberFormat('en-NZ', { maximumSignificantDigits: 3 });
const validDose = value => Number.isFinite(value) && value > 0;

const reduction = byId('reduction');
const customReduction = byId('customReduction');
const modeInputs = document.querySelectorAll('input[name="crossToleranceMode"]');
// The options sit below the Calculate button, so changing them refreshes a result already shown.
const refreshSingle = () => {
  if (singleResult.childElementCount) byId('calculateSingle').click();
};

const crossToleranceMode = () => document.querySelector('input[name="crossToleranceMode"]:checked').value;

function updateCrossTolerance() {
  byId('reductionOptions').classList.toggle('hidden', crossToleranceMode() !== 'reduce');
  byId('customReductionLabel').classList.toggle('hidden', reduction.value !== 'custom');
  refreshSingle();
}

for (const input of modeInputs) input.addEventListener('change', updateCrossTolerance);
reduction.addEventListener('change', updateCrossTolerance);
customReduction.addEventListener('input', refreshSingle);

// Returns the reduction as a percentage, or null when the custom value is invalid.
function reductionPercent() {
  if (reduction.value !== 'custom') return Number(reduction.value);
  const value = customReduction.valueAsNumber;
  return Number.isFinite(value) && value >= 0 && value <= 90 ? value : null;
}

function showSingle(...lines) {
  singleResult.replaceChildren(...lines.map(([text, className]) => {
    const p = document.createElement('p');
    p.textContent = text;
    if (className) p.className = className;
    return p;
  }));
}

function showMethadone(ome) {
  const basis = `${format.format(ome)} mg oral morphine equivalent per day`;
  const steady = 'Methadone takes five to seven days to reach steady state, so review daily, do not increase the dose within a week, and never use methadone for breakthrough pain.';
  const who = 'The conversion should be managed by a prescriber experienced with methadone, who is aware of its drug interactions and the risk of QT prolongation.';
  // Jeremy asked for the limits of the method to be stated on the result itself,
  // not only in the sources. The step at a band edge is the standard criticism of
  // these tables (J Community Hosp Intern Med Perspect. 2012;2(4):19541).
  const issues = 'Sources disagree and there is no agreed table: bpac\u2019s later opioids article (BPJ 49, 2012) uses 3:1 and 5:1 at lower doses, and the 2025 MASCC and ASCO guideline reached no consensus on any methadone ratio. The bands also step sharply at their edges, so 90 mg of morphine gives 22.5 mg here while 100 mg gives 12.5 mg. At exactly 90 or 300 mg the calculator uses the lower ratio, and so the higher dose, as bpac\u2019s own worked example does at 90 mg. Near an edge, start at the low end of what the methods give and titrate up rather than trusting the figure.';

  if (ome < 30) {
    showSingle(
      [`At ${basis}, treat as opioid naive: methadone 2.5 mg twice daily, or 5 mg once daily. For a frail older patient, start at 1 mg once daily.`],
      ['Dose bands and starting doses from bpac BPJ 18 (December 2008), Table 2.', 'note'],
      [issues, 'note'],
      [steady, 'note'],
      [who, 'warning']
    );
    return;
  }

  const ratio = methadoneRatio(ome);
  const calculated = ome / ratio;
  const start = Math.min(calculated, METHADONE_CAP);
  const [low, high] = methadoneRange(ome);
  const lines = [[`Suggested starting dose: methadone ${format.format(start)} mg/day, in two or three divided doses.`]];

  lines.push([`Based on ${basis} at ${ratio === 8 ? 'an' : 'a'} ${ratio}:1 ratio, which gives ${format.format(calculated)} mg/day.`
    + (calculated > METHADONE_CAP ? ` That exceeds the ${METHADONE_CAP} mg/day maximum bpac recommends for starting methadone outside hospital, so the figure shown is capped. Converting at this dose may be safer as an inpatient.` : ''), 'note']);
  lines.push(['The ratio rises with the daily morphine dose: 4:1 up to 90 mg, 8:1 from 90 to 300 mg, and 12:1 above 300 mg (bpac BPJ 18, December 2008, Table 2). It already allows for incomplete cross-tolerance, so do not reduce it further.', 'note']);
  lines.push([`Published methods disagree at this dose, giving ${format.format(low)} to ${format.format(high)} mg/day before any cap, so treat the figure as a starting point and titrate to effect.`, 'note']);
  lines.push([issues, 'note']);
  lines.push([steady, 'note']);
  lines.push([who, 'warning']);
  showSingle(...lines);
}

byId('calculateSingle').addEventListener('click', () => {
  const dose = fromDose.valueAsNumber;
  if (!validDose(dose)) {
    showSingle(['Enter a dose greater than zero.']);
    return;
  }
  if (from.value === to.value) {
    showSingle(['Select two different opioids to compare.']);
    return;
  }
  const target = medicines[to.value];
  const ome = dose * medicines[from.value].factor;
  const estimate = ome / targetFactor(target);
  if (!validDose(estimate)) {
    showSingle(['Dose outside the calculable range.']);
    return;
  }
  const equivalent = `${target.name}, ${format.format(estimate)} ${unit(target)}`;

  if (to.value === 'methadone') {
    showMethadone(ome);
    return;
  }

  if (crossToleranceMode() === 'none') {
    showSingle(
      [`Approximate equianalgesic equivalent: ${equivalent}.`],
      ['No allowance has been made for incomplete cross-tolerance. When switching opioids, the starting dose is usually 25–50% lower than this.', 'note']
    );
    return;
  }

  const percent = reductionPercent();
  if (percent === null) {
    showSingle(['Enter a reduction between 0 and 90%.']);
    customReduction.focus();
    return;
  }
  const reduced = estimate * (1 - percent / 100);
  const lines = [
    [`Suggested starting dose after a ${format.format(percent)}% reduction for incomplete cross-tolerance: ${target.name}, ${format.format(reduced)} ${unit(target)}.`],
    [`Equianalgesic equivalent before reduction: ${format.format(estimate)} ${unit(target)}.`, 'note']
  ];
  if (target.patch) {
    lines.push(['Round to an available patch strength; with a patch, also allow for the delay before it reaches steady state.', 'note']);
  }
  if (from.value === 'methadone') {
    lines.push(['Converting from methadone is unpredictable because of its long, variable half-life and nonlinear potency. Seek specialist advice.', 'warning']);
  }
  lines.push(['Provide breakthrough analgesia, monitor closely and titrate frequently after the switch.', 'note']);
  showSingle(...lines);
});

function updateRows() {
  for (const button of rows.querySelectorAll('.removeOpioid')) {
    button.classList.toggle('hidden', rows.children.length === 1);
  }
  totalResult.textContent = '';
}

function addRow() {
  const row = byId('opioidRow').content.firstElementChild.cloneNode(true);
  const select = row.querySelector('.opioidType');
  populate(select, 'codeine');
  bindDose(select, row.querySelector('.opioidDose'), row.querySelector('.doseLabel'), totalResult);
  row.querySelector('.removeOpioid').addEventListener('click', () => {
    row.remove();
    updateRows();
  });
  rows.append(row);
  updateRows();
}

byId('addOpioid').addEventListener('click', addRow);
addRow();

byId('calculateMultiple').addEventListener('click', () => {
  let total = 0;
  for (const row of rows.children) {
    const input = row.querySelector('.opioidDose');
    if (!validDose(input.valueAsNumber)) {
      totalResult.textContent = 'Enter a dose greater than zero for every opioid or remove the unused row.';
      input.focus();
      return;
    }
    total += input.valueAsNumber * medicines[row.querySelector('.opioidType').value].factor;
  }
  totalResult.textContent = validDose(total)
    ? `Estimated total: ${format.format(total)} mg oral morphine equivalent/day.`
    : 'Total outside the calculable range.';
});

// Enter in a dose box calculates, as it does in the steroid calculator.
document.querySelector('.opioid-root').addEventListener('keydown', event => {
  if (event.key !== 'Enter' || !event.target.matches('input[type="number"]')) return;
  event.preventDefault();
  byId(byId('multipleOpioids').contains(event.target) ? 'calculateMultiple' : 'calculateSingle').click();
});
})();
