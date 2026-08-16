export const oceanFragmentShader = /* glsl */ `
  uniform vec3 uSunDirection;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;
  uniform vec3 uIslandPosition;
  uniform float uIslandRadius;

  varying vec3 vWorldPosition;
  varying vec3 vNormal;
  varying float vFoamFactor;

  #include <fog_pars_fragment>

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);

    float fresnel = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), 3.0);
    float depthMix = clamp(length(vWorldPosition.xz - cameraPosition.xz) / 650.0, 0.0, 1.0);
    vec3 base = mix(uShallowColor, uDeepColor, mix(0.4, 0.92, depthMix));

    float islandDist = length(vWorldPosition.xz - uIslandPosition.xz);
    float shallowBand = 1.0 - smoothstep(uIslandRadius, uIslandRadius + 40.0, islandDist);
    base = mix(base, uShallowColor, shallowBand * 0.85);

    float shoreFoam = (1.0 - smoothstep(uIslandRadius, uIslandRadius + 6.0, islandDist))
                     * smoothstep(uIslandRadius - 5.0, uIslandRadius, islandDist);

    vec3 halfDir = normalize(uSunDirection + viewDir);
    float glint = pow(clamp(dot(normal, halfDir), 0.0, 1.0), 140.0) * 1.6;

    vec3 color = mix(base, vec3(0.86, 0.93, 0.98), fresnel * 0.55);
    color += vec3(1.0, 0.97, 0.88) * glint;
    color = mix(color, uFoamColor, clamp(vFoamFactor * 0.7 + shoreFoam, 0.0, 1.0));

    gl_FragColor = vec4(color, 1.0);

    #include <fog_fragment>
  }
`;
