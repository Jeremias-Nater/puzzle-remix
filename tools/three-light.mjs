// Makes the light on the surfaces of a bundled three.js 0.170 cheaper. Measured on an iPad of the 7th generation (bench/?parts=3): the highlights took 24 of
// the 62 ms of a picture of the tower, and about 20 of 65 in Marble Run.
//   node tools/three-light.mjs skyline/three.js        matt surfaces without a mirror picture of the surroundings (MeshStandardMaterial without an environment)
//   node tools/three-light.mjs games/x/three.js all    every surface, also shiny ones and those with an environment. Compare pictures
// Run it again after a new bundle (tools/three-parts.js); a second run changes nothing.
export function cheaper(s, all) { // s: any text with three's shaders in it, all that is found is changed
  const n = {}, swap = (name, r, to) => { n[name] = [...s.matchAll(new RegExp(r, 'g'))].length; s = s.replace(r, to) };
  swap('struct', /struct PhysicalMaterial \{/, (all ? '#define SHORT_LIGHT\n' : '') + `#if ! defined( PHYSICAL ) && ! defined( USE_ENVMAP )
	#define MATT
	#define SHORT_LIGHT
#endif
$&`);
  // the highlight of a lamp: Karis' and Lagarde's short form of the same formula, without square roots and powers
  const short = (f0, r) => `$&
	#ifdef SHORT_LIGHT
		float sa = ${r} * ${r}, sa2 = sa * sa;
		vec3 between = normalize( lightDir + viewDir );
		float nh = saturate( dot( normal, between ) ), lh = saturate( dot( lightDir, between ) ), sd = nh * nh * ( sa2 - 1.0 ) + 1.0;
		return ${f0} * ( RECIPROCAL_PI * sa2 / ( sd * sd * max( 0.1, lh * lh ) * ( 4.0 * sa + 2.0 ) ) );
	#else`;
  swap('lamp', /vec3 BRDF_GGX\( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material \) \{/, short('material.specularColor', 'material.roughness'));
  swap('lamp end', /(return F \* \( V \* D \);\s*)\}(?=\s*vec2 LTC_Uv)/, '$1#endif\n}');
  swap('coat', /vec3 BRDF_GGX_Clearcoat\( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material\) \{/, short('material.clearcoatF0', 'material.clearcoatRoughness'));
  swap('coat end', /(return F \* \( V \* D \);\s*)\}(?=\s*#endif\s*vec3 BRDF_GGX\()/, '$1#endif\n}');
  // highlights of the surroundings: without surroundings there are none, and light that is thrown to and fro between the tiny bumps of a surface doesn't show
  swap('around', /(void RE_IndirectSpecular_Physical\([^)]*\)\s*\{)([\s\S]*?reflectedLight\.indirectDiffuse \+= diffuse \* cosineWeightedIrradiance;\s*)\}/, `$1
#ifndef MATT$2#endif
}`);
  swap('to and fro', /float Ess = fab\.x \+ fab\.y;\s*float Ems = 1\.0 - Ess;\s*vec3 Favg[^;]*;\s*vec3 Fms[^;]*;\s*singleScatter \+= FssEss;\s*multiScatter \+= Fms \* Ems;/, `#ifdef SHORT_LIGHT
		singleScatter += FssEss;
	#else
		$&
	#endif`);
  // bent surfaces count as a little rougher, which needs the neighbouring pixels
  swap('bent', /vec3 dxy = max\( abs\( dFdx\( nonPerturbedNormal \) \), abs\( dFdy\( nonPerturbedNormal \) \) \);\s*float geometryRoughness = max\( max\( dxy\.x, dxy\.y \), dxy\.z \);/, `#ifdef MATT
	float geometryRoughness = 0.0;
#else
$&
#endif`);
  return {s, n};
}
if (globalThis.process?.argv?.[1]?.endsWith('three-light.mjs')) {
  const {readFileSync, writeFileSync} = await import('node:fs'), file = process.argv[2], was = readFileSync(file, 'utf8'); if (was.includes('SHORT_LIGHT')) { console.log('done already'); process.exit() }
  const {s, n} = cheaper(was, process.argv[3] === 'all'); for (const k in n) if (n[k] !== 1) { console.error(n[k] + ' times instead of once: ' + k); process.exit(1) }
  writeFileSync(file, s); console.log('changed ' + file);
}
