# Completion report: Opioid conversion calculator

> **Update, 24 December 2026:** version 1.1 is live and these files match the site. The known issues and next steps below are done. Doses and conversions did not change. The rest of this report describes the calculator as it was on 11 December 2026.

**Last updated:** 11 December 2026
**Calculator:** Opioid conversion calculator, shortcode `[opioid_calculator]`, server folder `opioid-calculator` (built-in calculator in the Medical Calculators plugin v2.0)

## Status

| Item | Status |
|---|---|
| Cross-tolerance option (with / without) | Done |
| Reduction choices and validation | Done |
| Methadone and patch safeguards | Done |
| Clinical guidance and references on the page | Done |
| Tested in mock WordPress preview (desktop and 375px) | Done |
| Upload zip built (`dist\opioid-calculator.zip`) | Done |
| Uploaded to the live site | **Not done** (site owner to upload) |
| Committed to git | **Not done** (git isn't on PATH on this machine) |
| Checked against the real site theme | **Not done** |

## What changed

### Cross-tolerance toggle (single opioid comparison)

A new **Cross-tolerance** section lets the user choose how the conversion is calculated:

- **Without cross-tolerance adjustment:** shows the equianalgesic equivalent, with a note that switching usually starts 25–50% lower.
- **With reduction for incomplete cross-tolerance:** shows a suggested starting dose, then the unreduced equivalent beneath it. Reduction choices:
  - 25% (usual minimum, the default)
  - 30%
  - 50% (more conservative)
  - Other: any value from 0 to 90%. Values outside that range are rejected.

Changing these options updates an existing result straight away, because the options sit below the Calculate button.

### Safeguards

| Situation | Behaviour |
|---|---|
| Methadone as the new opioid | No reduced dose is calculated. The equianalgesic figure is shown with a warning: the ratio is nonlinear and rises with dose, reductions of up to 90% have been cited, and specialist advice is advised. |
| Methadone as the current opioid | The reduced dose is shown with a warning that this conversion is unpredictable. |
| Patch as the new opioid (fentanyl, Norspan) | Note to round to an available patch strength and allow for the delay before it reaches steady state. |
| Every reduced result | Ends with advice to provide breakthrough analgesia, monitor closely and titrate frequently. |

### Guidance and sources

- A collapsible **Choosing the reduction** panel explains when to use a larger reduction (about 50%) or a smaller one, and gives the methadone caveat.
- **Conversion factors and sources** now has a note on the limited evidence, plus seven references: Swan & Bruera; Martyn et al. (NEJM 2019); ASCO guideline (Paice et al. 2023); Berninger & Tapper (J Palliat Med 2022); APS guideline (Chou et al. 2009); NIH P2P (Reuben et al. 2015); VA/DoD opioid guideline (2022).
- The page introduction now describes the with/without choice. It still says the result is a starting point for clinical judgement, not a prescription.

### Not changed

- The **Multiple opioids** mode only totals daily morphine equivalents, so it has no cross-tolerance option.
- Conversion factors are the same as before.

## Files changed

- `index.html`: cross-tolerance fieldset, guidance panel, references, new introduction text. The result area is now a `div` so it can hold several paragraphs.
- `script.js`: mode and reduction handling, reduction validation, methadone and patch messages, results shown as several paragraphs.
- `styles.css`: styles for the fieldset, radio buttons, reduction inputs and result notes and warnings, plus the mobile layout.

## Testing

All tests were run in the skill's mock WordPress preview (`preview.ps1`). No automated tests exist for this calculator.

| Case | Result |
|---|---|
| Morphine 60 mg/day → oxycodone, no adjustment | 40 mg/day ✔ |
| Same, 25% reduction | 30 mg/day ✔ |
| Same, 50% reduction | 20 mg/day ✔ |
| Same, custom 40% | 24 mg/day ✔ |
| Custom 95% | Rejected ("between 0 and 90%") ✔ |
| Morphine 60 mg/day → fentanyl patch, 40% reduction | 15 micrograms/hour (25 before reduction) plus patch note ✔ |
| Morphine 60 mg/day → methadone, reduction mode | 12.8 mg/day equianalgesic only, with methadone warning ✔ |
| Methadone 20 mg/day → morphine, 40% reduction | 56.4 mg/day (94 before reduction), with methadone warning ✔ |
| 375px width | Fits, no sideways scrolling ✔ |

## Known issues (pre-existing, not addressed)

- `index.html` is a full HTML page, but the plugin pastes it into the WordPress page body. Its relative `<link href="styles.css">` and `<script src="script.js">` give two harmless 404 errors in the browser console. The plugin loads both files itself, so the calculator still works. A later fix would make `index.html` a fragment.
- No `calculator.json`. The plugin uses its built-in definition for `opioid-calculator`.
- No version number or revision date in the footer. Adding them would help show which version is live.

## Next steps

1. Upload `dist\opioid-calculator.zip`: Dashboard → **Calculators → Installed calculators**, choose the zip, select **Update: Opioid calculator**, then Upload.
2. Clear the page and CDN cache, then check the live page, including on a phone.
3. Commit the changes to git.
4. If something breaks, use **Versions → Restore** on the calculator's row.
