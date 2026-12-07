// SPDX-License-Identifier: 0BSD
// Shared registration and teaching notes; editable .syn files own the actual scores.
export const perceptionLessons=[
 ['01-One-orbit.syn','01 · One orbit','One point / 8-second return / R and >','Start in WORLD Master with Loop off. Play the whole score, then edit only the final rotation angle.'],
 ['02-Differential-ensemble.syn','02 · Differential ensemble','Four radii / rates 1:2:3:4 / common return','Each member has its own explicit R path. Rates count revolutions per eight seconds. This is an authored ensemble, not a new indexed runtime operator.'],
 ['03-Rate-laws.syn','03 · Rate laws','Consecutive versus odd rates / shared period','Compare the sections at the same elapsed times: four seconds and eight seconds. Radii, size, level and duration remain identical.'],
 ['04-Break-and-return.syn','04 · Break and return','One displaced phase / recovery / visible hold','The fourth trajectory misses the first return by thirty degrees, recovers at sixteen seconds and holds. Paths interpolate through all four waypoints.'],
 ['05-Stationary-adaptation.syn','05 · Stationary adaptation','Adapt 12 s / rest 2 s / uniform test 8 s','Play the whole sequence. Rest and test are uniform except for the fixation cue; neither retains earlier pixels. Any reported afterimage belongs to the observer.'],
 ['06-Motion-adaptation.syn','06 · Motion adaptation','Moving adaptor / rest / stationary test','Compare with the stationary study. The test contains no programmed counter-motion. Selecting Test alone deliberately omits the adapting exposure.'],
 ['07-Identical-targets.syn','07 · Identical targets','Equal grey targets / different surrounds / reveal','The O1 layers keep both targets digitally identical despite their different surrounds. Reveal brings them together over a common grey. Native output is grayscale; projected luminance is uncalibrated.'],
 ['08-Visibility-sweep.syn','08 · Visibility sweep','Fixed reference / varying contrast / fixed midpoint','The left reference remains fixed while right opacity changes contrast around computational gray 0.5. Without responses and an estimation procedure this does not measure a threshold.'],
 ['09-Shared-clock.syn','09 · Shared clock, independent sound','Differential returns / independent synchronized cues','First establish the silent ensemble. Then compare coincident and shifted sound onsets. Audio and marks share score time but remain separate generators.'],
].map(([file,name,detail,guide])=>({file:'perception/'+file,name,detail,guide}));
