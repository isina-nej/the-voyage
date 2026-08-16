// Gerstner wave sum — 4 trains, horizontal + vertical displacement with analytic normals.
// Mirrors systems/wave.ts's height term exactly (same WAVES data, see systems/waveParams.ts)
// so ship buoyancy sampling and the visible surface never disagree.
export const oceanVertexShader = /* glsl */ `
  uniform float uTime;
  uniform vec4 uWaveA[4]; // dirX, dirZ, steepness(Q), wavelength
  uniform float uWaveSpeed[4];

  varying vec3 vWorldPosition;
  varying vec3 vNormal;
  varying float vFoamFactor;

  #include <fog_pars_vertex>

  const float TWO_PI = 6.28318530718;

  void main() {
    float x = position.x;
    float z = position.z;
    float y = 0.0;

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    float steepnessSum = 0.0;

    for (int i = 0; i < 4; i++) {
      vec2 dir = uWaveA[i].xy;
      float Q = uWaveA[i].z;
      float wavelength = uWaveA[i].w;
      float k = TWO_PI / wavelength;
      float A = Q * wavelength / TWO_PI;
      float speed = uWaveSpeed[i];
      float phase = k * dot(dir, vec2(position.x, position.z)) - speed * uTime;
      float s = sin(phase);
      float c = cos(phase);

      x += Q * A * dir.x * c;
      z += Q * A * dir.y * c;
      y += A * s;

      tangent.x -= Q * dir.x * dir.x * k * A * s;
      tangent.y += dir.x * k * A * c;
      tangent.z -= Q * dir.x * dir.y * k * A * s;

      binormal.x -= Q * dir.y * dir.x * k * A * s;
      binormal.y += dir.y * k * A * c;
      binormal.z -= Q * dir.y * dir.y * k * A * s;

      steepnessSum += Q * max(s, 0.0);
    }

    vec3 displaced = vec3(x, y, z);
    vNormal = normalize(cross(binormal, tangent));
    vFoamFactor = clamp(steepnessSum - 0.3, 0.0, 1.0);

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPosition = worldPosition.xyz;

    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;

    #include <fog_vertex>
  }
`;
