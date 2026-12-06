// SPDX-License-Identifier: 0BSD
/** Native hemispherical material. Hydra UV has its origin at the lower left. */
const direction=`
 vec2 disk = _st * 2.0 - 1.0;
 float radius = length(disk);
 float theta = min(radius, 1.0) * 1.5707963267948966;
 vec3 ray = vec3(disk.x * sin(theta) / max(radius, 0.000001), cos(theta), disk.y * sin(theta) / max(radius, 0.000001));
`;
export const DOME_FUNCTIONS=[
 {name:'domeGrating',type:'src',inputs:[{name:'frequency',type:'float',default:12},{name:'phase',type:'float',default:0},{name:'azimuth',type:'float',default:0},{name:'altitude',type:'float',default:0}],glsl:direction+`
 vec3 axis = vec3(sin(azimuth)*cos(altitude), sin(altitude), -cos(azimuth)*cos(altitude));
 float value = 0.5 + 0.5*cos(dot(ray,axis)*frequency*3.141592653589793 + phase);
 return vec4(vec3(value),1.0);
 `},
 {name:'domeRings',type:'src',inputs:[{name:'frequency',type:'float',default:12},{name:'phase',type:'float',default:0}],glsl:direction+`
 float value = 0.5 + 0.5*cos(theta*frequency + phase);
 return vec4(vec3(value),1.0);
 `}
];
