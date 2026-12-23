(() => {
const medicines = {
  morphine: { name: 'Morphine', factor: 1 },
  buprenorphine: { name: 'Buprenorphine transdermal patch (Norspan)', factor: 2, patch: true },
  codeine: { name: 'Codeine', factor: 0.15 },
  dihydrocodeine: { name: 'Dihydrocodeine modified-release (DHC Continus)', factor: 0.1 },
  fentanyl: { name: 'Fentanyl transdermal patch', factor: 2.4, patch: true },
  methadone: { name: 'Methadone', factor: 4.7 },
  oxycodone: { name: 'Oxycodone', factor: 1.5 },
  tapentadol: { name: 'Tapentadol (oral)', factor: 0.4 },
  tramadol: { name: 'Tramadol', factor: 0.2 }
};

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
  const estimate = dose * medicines[from.value].factor / target.factor;
  if (!validDose(estimate)) {
    showSingle(['Dose outside the calculable range.']);
    return;
  }
  const equivalent = `${target.name}, ${format.format(estimate)} ${unit(target)}`;

  if (crossToleranceMode() === 'none') {
    showSingle(
      [`Approximate equianalgesic equivalent: ${equivalent}.`],
      ['No allowance has been made for incomplete cross-tolerance. When switching opioids, the starting dose is usually 25–50% lower than this.', 'note']
    );
    return;
  }

  if (to.value === 'methadone') {
    showSingle(
      [`Approximate equianalgesic equivalent: ${equivalent}.`],
      ['No reduced starting dose is calculated for methadone. Its conversion ratio is nonlinear and rises with the morphine-equivalent dose, so a fixed percentage reduction does not apply (reductions of up to 90% have been cited). Seek specialist advice.', 'warning']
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
