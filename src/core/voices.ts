// SPDX-License-Identifier: 0BSD
// Kokoro-82M v1.0 voices and the languages syNo can speak with them.
// English (en, gb) uses kokoro-js's own phonemizer. Every other language is phonemized by
// espeak-ng (wasm, loaded on first use) and read by the chosen voice's style vector.
// German and Norwegian (nb) have no Kokoro voice: espeak gives their phonemes, read by a foreign
// voice (accented). With !tts say the macOS voices speak them natively (Anna, Nora …).

export type VoiceLang='en'|'gb'|'es'|'fr'|'it'|'pt'|'hi'|'ja'|'zh'|'de'|'nb';
/** engine 'say': the macOS system voice through the dev server (fast); default: Kokoro in the browser. */
export type VoiceEngine='say';
export interface VoiceSpec {voice:string;lang:VoiceLang;speed?:number;engine?:VoiceEngine}

/** Kokoro voice-id prefix → its native language. */
const PREFIX_LANG:Record<string,VoiceLang>={a:'en',b:'gb',e:'es',f:'fr',i:'it',p:'pt',h:'hi',j:'ja',z:'zh'};

export const KOKORO_VOICES=[
 'af_heart','af_alloy','af_aoede','af_bella','af_jessica','af_kore','af_nicole','af_nova','af_river','af_sarah','af_sky',
 'am_adam','am_echo','am_eric','am_fenrir','am_liam','am_michael','am_onyx','am_puck','am_santa',
 'bf_alice','bf_emma','bf_isabella','bf_lily','bm_daniel','bm_fable','bm_george','bm_lewis',
 'ef_dora','em_alex','em_santa','ff_siwis','if_sara','im_nicola','pf_dora','pm_alex','pm_santa',
 'hf_alpha','hf_beta','hm_omega','hm_psi','jf_alpha','jf_gongitsune','jf_nezumi','jf_tebukuro','jm_kumo',
 'zf_xiaobei','zf_xiaoni','zf_xiaoxiao','zf_xiaoyi','zm_yunjian','zm_yunxi','zm_yunxia','zm_yunyang',
] as const;

/** espeak-ng voice for each language (English too, when a foreign voice reads it). */
export const ESPEAK_LANG:Record<VoiceLang,string>={en:'en-us',gb:'en-gb',es:'es',fr:'fr-fr',it:'it',pt:'pt-br',hi:'hi',ja:'ja',zh:'cmn',de:'de',nb:'nb'};

/** Voice used when only a language is given. German borrows a male Spanish voice. */
export const DEFAULT_VOICE:Record<VoiceLang,string>={en:'af_heart',gb:'bf_emma',es:'ef_dora',fr:'ff_siwis',it:'if_sara',pt:'pf_dora',hi:'hf_alpha',ja:'jf_alpha',zh:'zf_xiaoxiao',de:'em_alex',nb:'bm_george'};
export const DEFAULT_SPEC:VoiceSpec={voice:'af_heart',lang:'en'};

const LANG_ALIASES:Record<string,VoiceLang>={nb:'nb',no:'nb','nb-no':'nb',nn:'nb',norwegian:'nb',norsk:'nb',bokmal:'nb','bokmål':'nb',english:'en',spanish:'es',german:'de',french:'fr',italian:'it',portuguese:'pt','es-es':'es','es-mx':'es','es-ar':'es','de-de':'de','fr-fr':'fr','it-it':'it',en:'en',us:'en','en-us':'en',gb:'gb',uk:'gb','en-gb':'gb',es:'es',sp:'es',fr:'fr',it:'it',pt:'pt',br:'pt','pt-br':'pt',hi:'hi',ja:'ja',jp:'ja',zh:'zh',cn:'zh',de:'de',ge:'de'};

/** en, gb, es, … also nb_NO / es-AR / Norwegian: locale codes and English names are accepted. */
export function parseLang(name:string):VoiceLang|undefined{return LANG_ALIASES[name.toLowerCase().replace(/_/g,'-')];}

/** Full id ('em_alex') or short name ('alex'). A short name shared by several languages
    (dora, alex, santa) resolves to the voice of the preferred language when it has one. */
export function parseVoice(name:string,preferred?:VoiceLang):string|undefined{
 const key=name.toLowerCase();
 if((KOKORO_VOICES as readonly string[]).includes(key))return key;
 const matches=KOKORO_VOICES.filter(id=>id.slice(3)===key);
 if(!matches.length)return undefined;
 return matches.find(id=>voiceLang(id)===preferred)??matches[0];
}

export function voiceLang(voice:string):VoiceLang{return PREFIX_LANG[voice[0]]??'en';}

/** True when kokoro-js reads the text itself; otherwise espeak phonemizes first. */
export function nativeEnglish(spec:VoiceSpec){return (spec.lang==='en'||spec.lang==='gb')&&(voiceLang(spec.voice)==='en'||voiceLang(spec.voice)==='gb');}

/** Stable key for one rendered phrase. The default voice keeps the bare text, so earlier
    renders (memory and IndexedDB) stay valid. */
export function phraseKey(text:string,spec?:VoiceSpec){
 const speed=spec?.speed??1;
 if(!spec||spec.voice===DEFAULT_SPEC.voice&&spec.lang===DEFAULT_SPEC.lang&&speed===1&&!spec.engine)return text;
 return `${spec.engine?spec.engine+'|':''}${spec.voice}|${spec.lang}|${speed===1?'':speed+'|'}${text}`;
}

/** Leading voice tag inside a lyric: '@alex', '@heart:es', '@:de'. Returns the rest of the text. */
export function lyricVoiceTag(text:string,preferred?:VoiceLang):{voice?:string;lang?:VoiceLang;prosody?:Prosody[];rest:string;error?:string}|undefined{
 const m=text.match(/^@([a-z_]*)(?::([a-z-]+))?((?:\/[a-z]+)*)(?:\s+|$)/i);if(!m)return undefined;
 const modes=m[3]?m[3].slice(1).split('/').map(x=>x.toLowerCase()):[];
 const unknown=modes.find(x=>!(x in PROSODY));if(unknown)return {rest:text,error:`Unknown prosody '${unknown}'. Use ${Object.keys(PROSODY).join(', ')}.`};
 const prosody=modes.length?checkProsody(modes as Prosody[]):undefined;if(typeof prosody==='string')return {rest:text,error:prosody};
 const lang=m[2]?parseLang(m[2]):undefined;
 if(m[2]&&!lang)return {rest:text,error:`Unknown voice language '${m[2]}'. Use ${Object.keys(DEFAULT_VOICE).join(', ')}.`};
 const voice=m[1]?parseVoice(m[1],lang??preferred):undefined;
 if(m[1]&&!voice)return {rest:text,error:`Unknown voice '${m[1]}'. Try heart, bella, michael, emma, george, dora, alex, siwis, sara, nicola.`};
 if(!m[1]&&!m[2]&&!prosody)return undefined;
 return {...(voice?{voice}:{}),...(lang?{lang}:{}),...(prosody?{prosody}:{}),rest:text.slice(m[0].length)};
}

/** Combine the score defaults with a phrase tag. The language belongs to the scene (score or
    tag); the voice to the speaker. With no language anywhere, a voice speaks its own. */
export function resolveVoice(defaults:{voice?:string;lang?:VoiceLang},tag?:{voice?:string;lang?:VoiceLang}):VoiceSpec{
 const lang=tag?.lang??defaults.lang??voiceLang(tag?.voice??defaults.voice??DEFAULT_SPEC.voice);
 const keep=defaults.voice&&(!tag?.lang||voiceLang(defaults.voice)===lang);
 return {voice:tag?.voice??(keep?defaults.voice!:DEFAULT_VOICE[lang]),lang};
}

/** Voice spec carried by a lyric event (absent = default English voice). */
type LyricVoice={voice?:string;lang?:VoiceLang;prosody?:Prosody[];tts?:VoiceEngine};
export function lyricSpec(lyrics:LyricVoice):VoiceSpec{
 const base=lyrics.voice?{voice:lyrics.voice,lang:lyrics.lang??voiceLang(lyrics.voice)}:DEFAULT_SPEC;
 const speed=prosodyShape(lyrics.prosody).speed;
 return {...base,...(speed===1?{}:{speed}),...(lyrics.tts?{engine:lyrics.tts}:{})};
}
export function lyricKey(lyrics:{text:string}&LyricVoice){return phraseKey(lyrics.text,lyricSpec(lyrics));}

// ---------------------------------------------------------------- prosody
// Delivery and emotion as presets on the existing chain, no other speech engine:
// speed goes to Kokoro (a new render), pitch re-pitches the rendered buffer (its length is
// then restored by the lyric time-stretch), the rest is filtering on the voice's output.
export interface ProsodyShape {
 speed:number;          // Kokoro speed (cadence)
 pitch:number;          // semitones, buffer re-pitch
 whisper:number;        // 0–1 noise-convolution amount (voicing removed)
 drive:number;          // 0–1 shout: saturation, presence, compression
 lowpass:number;        // Hz, 0 = off
 highpass:number;       // Hz, 0 = off
 presence:number;       // dB at 2.8 kHz
 gain:number;           // linear
}
const NEUTRAL:ProsodyShape={speed:1,pitch:0,whisper:0,drive:0,lowpass:0,highpass:0,presence:0,gain:1};
export const PROSODY={
 whisper:{speed:.92,whisper:1,highpass:300,presence:2,gain:.75},
 murmur:{speed:.9,whisper:1.75,highpass:300,presence:1,gain:.8},
 shout:{speed:1.1,pitch:2,drive:1,highpass:160,presence:6,gain:.9},
 calm:{speed:.85,pitch:-1,lowpass:5200,gain:.95},
 urgent:{speed:1.25,pitch:1,presence:4,highpass:120},
 sad:{speed:.78,pitch:-2,lowpass:3200,gain:.85},
 joy:{speed:1.1,pitch:2.5,presence:3},
 cold:{speed:1,pitch:-1,highpass:260,lowpass:6500,gain:.9},
} satisfies Record<string,Partial<ProsodyShape>>;
export type Prosody=keyof typeof PROSODY;
const DELIVERY=new Set<Prosody>(['whisper','murmur','shout']);
/** At most one delivery (whisper, shout) and one emotion; they combine. */
function checkProsody(modes:Prosody[]):Prosody[]|string{
 if(modes.length>2)return 'A lyric takes at most two prosody marks: one delivery (whisper, murmur, shout) and one emotion.';
 if(modes.filter(m=>DELIVERY.has(m)).length>1)return 'whisper, murmur and shout exclude each other.';
 if(modes.filter(m=>!DELIVERY.has(m)).length>1)return 'One emotion per phrase: calm, urgent, sad, joy or cold.';
 return modes;
}
/** Combined shape: speeds multiply, pitches add, filters take the narrower band, the rest the stronger value. */
export function prosodyShape(modes?:readonly Prosody[]):ProsodyShape{
 const out={...NEUTRAL};
 for(const mode of modes??[]){const p:Partial<ProsodyShape>=PROSODY[mode];
  out.speed*=p.speed??1;out.pitch+=p.pitch??0;out.whisper=Math.max(out.whisper,p.whisper??0);out.drive=Math.max(out.drive,p.drive??0);
  if(p.lowpass)out.lowpass=out.lowpass?Math.min(out.lowpass,p.lowpass):p.lowpass;out.highpass=Math.max(out.highpass,p.highpass??0);
  out.presence+=p.presence??0;out.gain*=p.gain??1;}
 out.speed=Math.round(out.speed*1000)/1000;
 return out;
}
