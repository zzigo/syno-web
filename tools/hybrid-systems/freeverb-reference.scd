// SPDX-License-Identifier: 0BSD
// One left impulse, two static rooms and a room updated during its decay.
(
var synth = SynthDef(\roomProbe, { |room=0.85, damp=0.30|
    var x = DelayN.ar(Impulse.ar(0), 0.01, 0.004), y = DC.ar(0);
    Out.ar(0, FreeVerb2.ar(x, y, 1, 0.85, 0.30)
        ++ FreeVerb2.ar(x, y, 1, 0.90, 0.22)
        ++ FreeVerb2.ar(x, y, 1, room, damp));
});
Score([
    [0, [\d_recv, synth.asBytes]],
    [0, [\s_new, \roomProbe, 1001, 0, 0]],
    [0.5, [\n_set, 1001, \room, 0.90, \damp, 0.22]],
    [3, [\n_free, 1001]],
    [3.1, [\c_set, 0, 0]]
]).write(thisProcess.argv[0]);
0.exit;
)
