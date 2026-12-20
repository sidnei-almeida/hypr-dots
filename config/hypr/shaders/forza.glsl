// forza.glsl - pos-processamento de tela pra Forza Horizon 2 (Azimuth + gamescope)
// Aplicado pelo Hyprland no frame final de 3440x1440, depois do downscale do gamescope.
//   1. CAS (AMD FidelityFX Contrast Adaptive Sharpening) - devolve a nitidez que o downscale come
//   2. Vibrance - cores mais vivas sem estourar pele/asfalto
//   3. Curva S suave - um pouco mais de contraste, cara menos "console 2014"
// Ajuste fino: os tres valores em CONFIG abaixo.

#version 300 es
precision highp float;

in vec2 v_texcoord;
uniform sampler2D tex;
out vec4 fragColor;

// ---------------- CONFIG ----------------
const float SHARPNESS = 0.55;   // 0.0 = nada, 1.0 = maximo (0.4-0.6 e o ponto doce)
const float VIBRANCE  = 0.20;   // o vibrance padrao do sistema usa 0.15
const float CONTRAST  = 0.18;   // 0.0 = nada, 0.3 ja fica pesado
// ----------------------------------------

vec3 fetch(ivec2 px, ivec2 size) {
    return texelFetch(tex, clamp(px, ivec2(0), size - 1), 0).rgb;
}

vec3 cas(ivec2 px, ivec2 size, vec3 e) {
    vec3 a = fetch(px + ivec2(-1, -1), size);
    vec3 b = fetch(px + ivec2( 0, -1), size);
    vec3 c = fetch(px + ivec2( 1, -1), size);
    vec3 d = fetch(px + ivec2(-1,  0), size);
    vec3 f = fetch(px + ivec2( 1,  0), size);
    vec3 g = fetch(px + ivec2(-1,  1), size);
    vec3 h = fetch(px + ivec2( 0,  1), size);
    vec3 i = fetch(px + ivec2( 1,  1), size);

    vec3 mnRGB  = min(min(min(d, e), min(f, b)), h);
    vec3 mnRGB2 = min(mnRGB, min(min(a, c), min(g, i)));
    mnRGB += mnRGB2;
    vec3 mxRGB  = max(max(max(d, e), max(f, b)), h);
    vec3 mxRGB2 = max(mxRGB, max(max(a, c), max(g, i)));
    mxRGB += mxRGB2;

    vec3 rcpMRGB = 1.0 / max(mxRGB, vec3(1e-4));
    vec3 ampRGB  = clamp(min(mnRGB, 2.0 - mxRGB) * rcpMRGB, 0.0, 1.0);
    ampRGB = inversesqrt(max(ampRGB, vec3(1e-4)));

    float peak = -3.0 * SHARPNESS + 8.0;
    vec3 wRGB = -1.0 / (ampRGB * peak);
    vec3 rcpWeightRGB = 1.0 / (4.0 * wRGB + 1.0);

    vec3 window = (b + d) + (h + f);
    return clamp((window * wRGB + e) * rcpWeightRGB, 0.0, 1.0);
}

vec3 vibrance(vec3 color) {
    const vec3 coefLuma = vec3(0.212656, 0.715158, 0.072186);
    float luma = dot(coefLuma, color);
    float maxC = max(color.r, max(color.g, color.b));
    float minC = min(color.r, min(color.g, color.b));
    float sat  = maxC - minC;
    vec3 coeff = vec3(-VIBRANCE);
    vec3 p = (sign(coeff) * sat - 1.0) * coeff + 1.0;
    return mix(vec3(luma), color, p);
}

vec3 scurve(vec3 color) {
    vec3 s = color * color * (3.0 - 2.0 * color);  // smoothstep(0,1,x)
    return mix(color, s, CONTRAST);
}

void main() {
    ivec2 size = textureSize(tex, 0);
    ivec2 px = ivec2(v_texcoord * vec2(size));
    vec4 src = texelFetch(tex, clamp(px, ivec2(0), size - 1), 0);

    vec3 color = cas(px, size, src.rgb);
    color = vibrance(color);
    color = scurve(color);

    fragColor = vec4(clamp(color, 0.0, 1.0), src.a);
}
