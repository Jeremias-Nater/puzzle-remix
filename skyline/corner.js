// Light worked out at the corners of a shape instead of at every point of the picture. Seen from far a triangle of the tower is hardly bigger than a point, so it
// looks the same, and a weak graphics chip has far less to do: there the light took most of the time of a picture (bench/?parts).
// soft(m) makes a MeshStandardMaterial able to do it, far(true) switches all of them. Only for matt, one-sided surfaces without an environment.
const all = new Set(); let on = false;
export const soft = m => {
  const was = m.onBeforeCompile, key = was.toString(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); if ('CORNER' in m.defines) corner(s) }; m.customProgramCacheKey = () => key;
  all.add(m); if (on) m.defines.CORNER = ''; return m;
};
export const far = v => { if (v === on) return false; on = v; for (const m of all) { if (v) m.defines.CORNER = ''; else delete m.defines.CORNER; m.needsUpdate = true } return true };
// vLit: x the light of the sun, y its highlight, z how much of the sky a place sees, w the rim
const corner = s => {
  s.vertexShader = 'uniform float roughness;\nvarying vec4 vLit;\n' + s.vertexShader.replace('varying vec3 vViewPosition;', 'vec3 vViewPosition;').replace('#include <normal_pars_vertex>', 'vec3 vNormal;\n#include <lights_pars_begin>')
    .replace('vViewPosition = - mvPosition.xyz;', `vViewPosition = - mvPosition.xyz;
	{ vec3 eye = normalize( vViewPosition ), to = directionalLights[ 0 ].direction, between = normalize( to + eye );
	float sa = roughness * roughness, sa2 = sa * sa, nh = saturate( dot( vNormal, between ) ), lh = saturate( dot( to, between ) ), sd = nh * nh * ( sa2 - 1.0 ) + 1.0;
	vLit.x = saturate( dot( vNormal, to ) ); vLit.y = vLit.x * 0.04 * RECIPROCAL_PI * sa2 / ( sd * sd * max( 0.1, lh * lh ) * ( 4.0 * sa + 2.0 ) );
	vLit.z = 0.5 * dot( vNormal, hemisphereLights[ 0 ].direction ) + 0.5; vLit.w = pow2( 1.0 - abs( dot( vNormal, eye ) ) ); }`);
  s.fragmentShader = 'varying vec4 vLit;\n' + s.fragmentShader.replace('varying vec3 vViewPosition;', '').replace('#include <normal_pars_fragment>', '')
    .replace(/#include <roughnessmap_fragment>[\s\S]*?#include <clearcoat_normal_fragment_maps>/, '').replace(/float rim=[^;]*;/, 'float rim=vLit.w;')
    .replace(/#include <lights_physical_fragment>[\s\S]*?#include <aomap_fragment>/, `vec3 sunlight = directionalLights[ 0 ].color;
	#ifdef USE_SHADOWMAP
		DirectionalLightShadow sh = directionalLightShadows[ 0 ];
		if ( receiveShadow ) sunlight *= getShadow( directionalShadowMap[ 0 ], sh.shadowMapSize, sh.shadowIntensity, sh.shadowBias, sh.shadowRadius, vDirectionalShadowCoord[ 0 ] );
	#endif
	reflectedLight.directDiffuse = diffuseColor.rgb * RECIPROCAL_PI * vLit.x * sunlight; reflectedLight.directSpecular = vLit.y * sunlight;
	reflectedLight.indirectDiffuse = diffuseColor.rgb * RECIPROCAL_PI * mix( hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, vLit.z );`);
};
