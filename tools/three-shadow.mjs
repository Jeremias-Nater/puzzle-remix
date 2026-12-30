// Makes the soft shadows (PCFSoftShadowMap) of a bundled three.js 0.170 cheaper to look up: 4 instead of 16 reads per pixel. The picture stays the
// same: the graphics chip compares and mixes four neighbours in one read, and the four weights are those of three's own formula.
//   node tools/three-shadow.mjs skyline/three.js        run it again after a new bundle (tools/three-parts.js); a second run changes nothing
import {readFileSync, writeFileSync} from 'node:fs';
const file = process.argv[2]; let s = readFileSync(file, 'utf8'); if (s.includes('sampler2DShadow directionalShadowMap')) { console.log('done already'); process.exit() }
const swap = (r, to) => { const n = [...s.matchAll(new RegExp(r, 'g'))].length; if (n !== 1) { console.error(n + ' times instead of once: ' + r); process.exit(1) } s = s.replace(r, to) };
const Depth = s.match(/(\w+)=class extends \w+\{constructor\([^)]*\)\{[^{}]*this\.isDepthTexture=!0/)[1];
swap(/uniform sampler2D directionalShadowMap\[/, 'uniform highp sampler2DShadow directionalShadowMap[');
swap(/float getShadow\( sampler2D shadowMap,/, `float getShadow( highp sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		if ( shadowIntensity <= 0.0 ) return 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		if ( shadowCoord.x < 0.0 || shadowCoord.x > 1.0 || shadowCoord.y < 0.0 || shadowCoord.y > 1.0 || shadowCoord.z > 1.0 ) return 1.0;
		vec2 f = fract( shadowCoord.xy * shadowMapSize + 0.5 );
		vec2 at = shadowCoord.xy * shadowMapSize - f;
		vec2 wa = 2.0 - f, wb = 1.0 + f;
		vec2 a = ( at - 1.0 + 1.0 / wa ) / shadowMapSize, b = ( at + 1.0 + f / wb ) / shadowMapSize;
		float shadow = ( wa.y * ( wa.x * texture( shadowMap, vec3( a, shadowCoord.z ) ) + wb.x * texture( shadowMap, vec3( b.x, a.y, shadowCoord.z ) ) )
			+ wb.y * ( wa.x * texture( shadowMap, vec3( a.x, b.y, shadowCoord.z ) ) + wb.x * texture( shadowMap, vec3( b, shadowCoord.z ) ) ) ) / 9.0;
		return mix( 1.0, shadow, shadowIntensity );
	}
	$&`);
swap(/(\w+)\.shadow&&\1\.shadow\.map\?\1\.shadow\.map\.texture:null/, '$1.shadow&&$1.shadow.map?($1.isDirectionalLight&&$1.shadow.map.depthTexture||$1.shadow.map.texture):null');
swap(/(\w+)\.map=new (\w+)\((\w+)\.x,\3\.y,(\w+)\),\1\.map\.texture\.name=(\w+)\.name\+"\.shadowMap"/, `$&,$5.isDirectionalLight&&($1.map.depthTexture=new ${Depth}($3.x,$3.y),$1.map.depthTexture.compareFunction=515,$1.map.depthTexture.magFilter=$1.map.depthTexture.minFilter=1006)`);
// a light whose shadows were not drawn yet: an empty depth picture instead of an empty picture
swap(/function (\w+)\(i,t,e\)\{let n=this\.cache,s=t\.length,r=(\w+)\(e,s\);(\w+)\(n,r\)\|\|\(i\.uniform1iv\(this\.addr,r\),(\w+)\(n,r\)\);for\(let o=0;o!==s;\+\+o\)e\.setTexture2D\(t\[o\]\|\|(\w+),r\[o\]\)\}/, (all, ...m) => { const none = s.match(/this\.type===i\.SAMPLER_2D_SHADOW\?\((\w+)\.compareFunction=/)[1]; return all.replace("t[o]||" + m[4], `t[o]||(this.type===i.SAMPLER_2D_SHADOW?(${none}.version||(${none}.compareFunction=515,${none}.needsUpdate=!0),${none}):${m[4]})`) });
writeFileSync(file, s); console.log('changed ' + file);
