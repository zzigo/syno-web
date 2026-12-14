import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../src/core/parser';
import {chopPartnerLevel} from '../src/audio/effects';

const score = (source: string) => {
  const compiled = compile(source);
  assert.deepEqual(compiled.diagnostics, [], compiled.diagnostics[0]?.message);
  return compiled;
};

test('a bare chopper still closes to silence', () => {
  const compiled = score("s220h1'1");
  assert.equal(compiled.events.length, 1);
  assert.equal(compiled.events[0].chop, 1);
  assert.equal(compiled.events[0].chopRole, undefined);
  assert.equal(compiled.events[0].chopTalea, undefined);
});

test('h[name] plays the named sound in the closed half of the same gate', () => {
  const compiled = score("tone=s220v3\nair=n2v2\ntoneh1[air]'2");
  assert.equal(compiled.events.length, 2);
  const host = compiled.events.find(event => event.wave === 's');
  const partner = compiled.events.find(event => event.wave === 'n');
  assert.ok(host && partner);
  assert.equal(host.chopRole, 'host');
  assert.equal(partner.chopRole, 'partner');
  assert.equal(host.t, partner.t);
  assert.equal(host.dur, 2);
  assert.equal(partner.dur, 2);
  assert.equal(host.chop, 1);
  assert.equal(partner.chop, 1);
  assert.equal(host.chopTalea, undefined);
});

test('a talea replaces the chopper clock and keeps h as the fade', () => {
  const compiled = score("tone=s220v3\nair=n1v2\ntoneh[air'0.1'0.9]'2");
  const host = compiled.events.find(event => event.chopRole === 'host')!;
  const partner = compiled.events.find(event => event.chopRole === 'partner')!;
  assert.deepEqual(host.chopTalea, [0.1, 0.9]);
  assert.deepEqual(partner.chopTalea, [0.1, 0.9]);
  assert.equal(host.chop, 1);
  assert.equal(chopPartnerLevel([0.1, 0.9], 0.05, 0.004, true), 1);
  assert.equal(chopPartnerLevel([0.1, 0.9], 0.5, 0.004, true), 0);
  assert.equal(chopPartnerLevel([0.1, 0.9], 0.5, 0.004, false), 1);
});

test('a control function in the chopper bracket stays a control', () => {
  const compiled = score("fade=[=2]\ns220h1[fade]'1");
  assert.equal(compiled.events.length, 1);
  assert.equal(compiled.events[0].chopRole, undefined);
});

test('the partner has to be a sound written earlier, and a talea needs both sides', () => {
  assert.match(compile('s220h1[air]').diagnostics[0]?.message ?? '', /air/);
  assert.match(compile("tone=s220\ntoneh[tone'0.1]").diagnostics[0]?.message ?? '', /both sides/);
  assert.match(compile("tone=s220\nair=n2\ntoneh[tone'0.25:air'0.75]").diagnostics[0]?.message ?? '', /one partner/);
  const spaced = compile("tone=s220v3\nair=n2v2\ntone h1[air]'2");
  assert.ok(spaced.diagnostics.length || spaced.events.every(event => event.chopRole === undefined));
});
