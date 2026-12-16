// SPDX-License-Identifier: 0BSD
// Finite NRT freeze of subFilterSwitch control and audio stems.
// argv[0] = Score OSC path. Six mono stems at 48 kHz / block 64:
//   0 parameter  1 regimeB  2 switched  3 sub  4 delayMix L  5 wet L
(
var synth = SynthDef(\subFilterSwitchRef, {
	|out = 0, amp = 0.85, subLevel = 0.5, subFreq = 48,
	reverbMix = 0.35, roomSize = 0.85, damp = 0.3, distAmt = 0.4,
	switchRate = 0.35, fbAmt = 0.55, delayTime = 0.12, noiseAmt = 0.7|

	var parameter, delta, previous, crossing;
	var regimeA, regimeB, transition, lagTime;
	var noiseSrc, bpfA, bpfB, switched, switchedLag;
	var sub, subGlide, subEnv, subDuck;
	var delayLine, fb, delaySig, delayMix;
	var glitchBus, clipped, clean;
	var dryL, dryR, wet, signal;

	// Seed once so this NRT freeze is bit-stable on the same SC build.
	RandSeed.ir(1, 3181);

	parameter = SinOsc.kr(switchRate).range(0.2, 0.8) + LFNoise1.kr(0.07).range(-0.12, 0.12);
	delta = parameter - 0.5;
	previous = Delay1.kr(delta);
	crossing = ((delta >= 0) * (previous < 0)) + ((delta < 0) * (previous >= 0));

	regimeA = (delta < 0);
	regimeB = (delta >= 0);
	transition = Trig1.kr(crossing, 0.08);
	lagTime = 0.08 + (regimeB * 0.25);

	noiseSrc = PinkNoise.ar(1) + WhiteNoise.ar(0.3);
	bpfA = BPF.ar(noiseSrc, 700, 0.25);
	bpfB = BPF.ar(noiseSrc, 3200, 0.9);

	switchedLag = Lag.kr(regimeA, lagTime);
	switched = (bpfA * switchedLag) + (bpfB * (1 - switchedLag));
	switched = switched * LFNoise2.kr(0.15).range(0.4, 1.0) * noiseAmt;

	subGlide = Lag.kr(subFreq * (1 + (regimeB * 0.5)), 0.15);
	sub = LPF.ar(SinOsc.ar(subGlide), 80 + (regimeB * 60));
	subEnv = LFNoise2.kr(0.06).range(0.5, 1.0);
	subDuck = 1 - (Decay2.ar(K2A.ar(transition), 0.01, 0.25) * 0.45);
	sub = sub * subEnv * subLevel * regimeA * subDuck;

	delayLine = DelayC.ar(switched, 0.5, Lag.kr(delayTime * (1 + (regimeB * 0.6)), 0.2));
	fb = Lag.kr(fbAmt * (0.6 + (regimeB * 0.5)), 0.3);
	delaySig = LocalIn.ar(2);
	delaySig = (delayLine ! 2 + (delaySig * fb)).tanh;
	LocalOut.ar(delaySig);
	delayMix = delaySig * (0.4 + (regimeB * 0.4));

	glitchBus = switched + delayMix;
	clean = glitchBus * (1 - (regimeB * distAmt * 0.4));
	clipped = (glitchBus * (1 + (regimeB * distAmt * 4))).clip(-0.9, 0.9);
	glitchBus = clean + clipped;

	dryL = sub + glitchBus[0];
	dryR = sub + DelayC.ar(glitchBus[1], 0.02, 0.011);
	wet = FreeVerb2.ar(dryL, (dryR * 1.6).fold(-1, 1), 1.0, roomSize + (regimeB * 0.05), damp - (regimeB * 0.08));
	wet = LPF.ar(wet, 7000);

	signal = [
		(dryL * (1 - reverbMix)) + (wet[0] * reverbMix * 0.7),
		((dryR * 1.6).fold(-1, 1) * (1 - reverbMix)) + (wet[1] * reverbMix * 0.7)
	];
	signal = Limiter.ar(LeakDC.ar(signal), 0.95, 0.01) * amp;

	Out.ar(out, [
		K2A.ar(parameter),
		K2A.ar(regimeB),
		switched,
		sub,
		delayMix[0],
		wet[0]
	]);
});

Score([
	[0, [\d_recv, synth.asBytes]],
	[0, [\s_new, \subFilterSwitchRef, 1001, 0, 0]],
	[8, [\n_free, 1001]],
	[8.1, [\c_set, 0, 0]]
]).write(thisProcess.argv[0]);
0.exit;
)
