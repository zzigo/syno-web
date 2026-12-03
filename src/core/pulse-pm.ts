// SPDX-License-Identifier: 0BSD
import type {FeedbackPmSpec,PulsePmSpec} from './types';
/** The SuperCollider tweet as a configuration of the open z voice (β comes from i, default 1). */
export function pulsePmFromTweet(z:FeedbackPmSpec):PulsePmSpec{
 return {base:0,rates:[z.rate1,z.rate2],jump:z.pitch,leak:z.decay,follow:true,source:'self',feedback:z.feedback,drive:z.drive,delaySamples:z.delaySamples};
}
