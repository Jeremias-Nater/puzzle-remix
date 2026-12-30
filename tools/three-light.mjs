// Makes the light on MeshStandardMaterial of a bundled three.js 0.170 cheaper. Measured on an iPad of the 7th generation (bench/?parts=3): the highlights
// took 24 of the 62 ms of a picture of the tower. For matt surfaces (roughness about .5 and more) without a mirror picture of the surroundings; what shines keeps
// three's own formula: MeshPhysicalMaterial, and everything with an environment.
//   node tools/three-light.mjs skyline/three.js        run it again after a new bundle (tools/three-parts.js); a second run changes nothing
import {readFileSync, writeFileSync} from 'node:fs';
const file = process.argv[2]; let s = readFileSync(file, 'utf8'); if (s.includes('MATT')) { console.log('done already'); process.exit() }
const swap = (r, to) => { const n = [...s.matchAll(new RegExp(r, 'g'))].length; if (n !== 1) { console.error(n + ' times instead of once: ' + r); process.exit(1) } s = s.replace(r, to) };
swap(/struct PhysicalMaterial \{/, `#if ! defined( PHYSICAL ) && ! defined( USE_ENVMAP )
	#define MATT
#endif
$&`);
// the highlight of a lamp: Karis' and Lagarde's short form of the same formula, without square roots and powers
swap(/vec3 BRDF_GGX\( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material \) \{/, `$&
	#ifdef MATT
		float a = material.roughness * material.roughness, a2 = a * a;
		vec3 between = normalize( lightDir + viewDir );
		float nh = saturate( dot( normal, between ) ), lh = saturate( dot( lightDir, between ) ), d = nh * nh * ( a2 - 1.0 ) + 1.0;
		return material.specularColor * ( RECIPROCAL_PI * a2 / ( d * d * max( 0.1, lh * lh ) * ( 4.0 * a + 2.0 ) ) );
	#else`);
swap(/(return F \* \( V \* D \);\s*)\}(?=\s*vec2 LTC_Uv)/, '$1#endif\n}');
// highlights of the surroundings: there are none
swap(/(void RE_IndirectSpecular_Physical\([^)]*\)\s*\{)([\s\S]*?reflectedLight\.indirectDiffuse \+= diffuse \* cosineWeightedIrradiance;\s*)\}/, '$1\n#ifndef MATT$2#endif\n}');
// bent surfaces count as a little rougher, which needs the neighbouring pixels
swap(/vec3 dxy = max\( abs\( dFdx\( nonPerturbedNormal \) \), abs\( dFdy\( nonPerturbedNormal \) \) \);\s*float geometryRoughness = max\( max\( dxy\.x, dxy\.y \), dxy\.z \);/, `#ifdef MATT
	float geometryRoughness = 0.0;
#else
$&
#endif`);
writeFileSync(file, s); console.log('changed ' + file);
