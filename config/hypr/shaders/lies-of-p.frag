#version 300 es
precision highp float;

in  vec2 v_texcoord;
uniform sampler2D tex;
out vec4 fragColor;

// NÃO declare `uniform float time` aqui. O Hyprland recusa o shader com
//
//   screen shader uses uniform 'time' which requires debug:damage_tracking
//   to be switched off
//
// e desligar o damage tracking manda a GPU redesenhar a tela inteira todo
// quadro — custo alto e permanente, para animar grão. Não vale a troca.
// Como o grão é semeado pela luminância do pixel (ver o passo 11), ele se
// renova sozinho quando a imagem se move, que é quando o olho notaria.

// ══════════════════════════════════════════════════════════════════════
//  Lies of P — Krat, Belle Époque em ruínas
// ══════════════════════════════════════════════════════════════════════
//
// A direção de arte da Neowiz descreve Krat pela DUALIDADE do período:
// arquitetura Beaux-Arts e cartaz Art Nouveau de um lado, indústria e metal
// do outro. Em cor isso é uma coisa só — LAMPIÃO A GÁS contra PEDRA FRIA —
// e é o eixo inteiro deste perfil.
//
// O ganho quente nas altas luzes é o gás. A pedra é CINZA, e é por ser cinza
// que a chama parece quente: em Krat a cor está nas FONTES de luz, nunca no
// ar nem na sombra.
//
// HALAÇÃO com limiar 0.68, o mais baixo do conjunto — ou seja, ela
// pega mais cedo que as outras e espalha mais. Motivo: as fontes de luz de
// Krat são chama nua atrás de vidro, e chama atrás de vidro é o caso em que
// o halo é mais forte no mundo real. Sem isso o lampião vira um adesivo
// laranja colado na parede, que é como o jogo aparece na tela quando nada
// espalha.
//
// Souls-like passa metade do tempo lendo o cenário para achar caminho e o
// resto lendo a animação do inimigo no escuro, então aqui perder sombra não
// é perder clima, é perder a partida. O que garante a leitura é o pivô e a
// compensação de gama da tela, NÃO piso levantado — piso levantado põe véu
// na tela inteira e ainda assim não devolve detalhe nenhum.
//
// ── Revisão 2026-12-24: cor por matiz, fim das manchas azuis ──
// Pedido: menos azulão, sem mancha azulada, cor mais complexa. Medido nas
// capturas oficiais do jogo, a versão de 2026-12-20 fazia a área azulada de
// uma cena de céu cinza ir de 6% para 51% da tela. Eram três causas somadas:
//
//   1. O contraste por canal. Girar R, G e B separados em torno do pivô
//      eleva a RAZÃO entre eles a 1.42: a pedra 10% azulada vira 15%.
//   2. O vibrance da biblioteca. O sinal do coeficiente faz o peso valer
//      1 + amt * (1 + croma), ou seja, ele realça MAIS o que já é saturado,
//      o contrário do que o comentário de lá promete.
//   3. O tom com máscara de croma (lift e gama azuis): a névoa cruza o
//      limiar em alguns pontos e em outros não, e isso desenha mancha.
//
// ── Revisão 2026-12-24 (final): pesquisa, e um quadro real do jogo ──
// As duas tentativas do mesmo dia graduavam por FAIXA DE MATIZ e cortavam o
// azul com 95 graus de largura. A névoa verde-água das carcaças (matiz ~195)
// caía a menos da metade do croma e ficava cinza ao lado do resto.
//
// A ordem agora é a de mesa de cor: primeiro neutraliza, depois dá o visual.
//   tirar_veu  tira da sombra só o azul FRACO (limiar macio no eixo b do
//              OKLab), antes do contraste, sem tocar em verde nem em ergo;
//   krat       vibrance em OKLab com o mesmo ganho para todos os matizes, e um
//              pouco a mais para o vermelho.
// O pé da curva abriu (0.690 -> 0.600): no quadro real, 17% da tela ia a preto.
//
// ── Revisão 2026-12-25: azul e verde de volta ──
// Ainda saía cinza onde o jogo é azul. O véu ia até L 0.65 e deixava 10% a 60%
// da cor do azul fraco. Medido em quadros reais da Estação de Krat, o azul da
// noite mora em L 0.12-0.24 com croma ~0.008: era exatamente o que sumia.
//   · o véu agora só pega o quase preto (some em L 0.14);
//   · verde e verde-água ganham um extra (FRIO), como o vermelho já tinha;
//   · cor escura que não cabe no sRGB vira um pouco de luz (LUZ_DA_COR) em vez
//     de perder croma;
//   · o ganho do lampião tira menos azul das luzes (0.93 -> 0.965).
//
// Teste de regressão (tools/shader-teste/varre.py): nenhum matiz pode ter ganho
// de croma abaixo de ~1, nem no escuro nem com pouca cor.

// ── Exposição e curva ──
const float EXPOSICAO     = 1.000;
const float CONTRASTE     = 1.360;
const float PIVO          = 0.588;
const float CALCANHAR     = 0.022;
const float ABERTURA_PE   = 0.600;
const float JOELHO        = 0.870;
const float CURVA_POR_CANAL = 0.650;  // 1 = contraste por canal (satura junto), 0 = só na luminância

// ── Cor: ganho das altas luzes (lift e gama neutros: a sombra não leva tinta) ──
const vec3  LIFT          = vec3(0.0);
const vec3  GAMA          = vec3(1.0);
const vec3  GANHO         = vec3(1.0250, 1.0000, 0.9650);  // lampião a gás

// ── Véu azul (sai ANTES do contraste) ──
const float VEU_SOMBRA    = 0.012;  // quanto azul fraco sai do quase preto, em unidades de b do OKLab
const float VEU_INI       = 0.060;  // até esta claridade o véu sai inteiro
const float VEU_FIM       = 0.140;  // daqui para cima não sai nada: céu, pedra fria e névoa ficam azuis

// ── Cor viva, igual para TODOS os matizes ──
const float VIVO_FRACO    = 1.650;  // ganho de quem tem pouca cor
const float VIVO_FORTE    = 1.350;  // ganho de quem já tem muita
const float VERMELHO      = 1.150;  // um pouco a mais para o vermelho, por cima do ganho
const float FRIO          = 1.200;  // e para verde e verde-água, fora do preto; o azul puro já fica igual aos outros
const float LUZ_DA_COR    = 0.600;  // cor que não cabe no sRGB vira luz em vez de virar cinza
const float SOMBRA_CROMA  = 0.900;  // croma que sobra no preto
const float CROMA_JOELHO  = 0.165;  // daqui para cima a cor comprime
const float CROMA_TETO    = 0.280;  // e nunca passa daqui
const float DENSIDADE     = 0.040;  // cor cheia escurece, como corante em filme

// ── Ótica ──
const float CLAREZA       = 0.260;
const float CLAREZA_RAIO  = 9.000;
const float LIMITE_CLAREZA = 3.500;
const float HALACAO       = 0.110;  // chama nua atrás de vidro
const float HAL_LIMIAR    = 0.680;
const float HAL_RAIO      = 22.000;
const vec3  HAL_TINT      = vec3(1.0000, 0.5600, 0.3000);
const float ABERRACAO     = 0.450;
const float VINHETA       = 0.220;
const float VIN_RAIO      = 0.300;
const float VIN_CROMA     = 0.040;

// ── Filme e painel ──
const float GRAO          = 0.022;
const float PISO          = 0.000;  // zero: o que salva a sombra é o pivô, não véu

// ══════════════════════════════════════════════════════════════════════
//  BIBLIOTECA — idêntica, byte a byte, nos sete perfis.
//
//  O Hyprland não tem #include para shader de tela. Se alterar qualquer
//  coisa daqui para baixo, altere nos sete arquivos:
//      ~/.config/hypr/shaders/{alien-isolation,breakpoint,gaming,gtav,
//                              lies-of-p,rdr2,witcher3}.frag
//  Os marcadores BIBLIOTECA / FIM DA BIBLIOTECA delimitam o bloco.
// ══════════════════════════════════════════════════════════════════════

const vec3 LUMA = vec3(0.212656, 0.715158, 0.072186);

// ── Espaço de cor ─────────────────────────────────────────────────────
//
// TUDO daqui para baixo acontece em LUZ LINEAR, e essa é a mudança que
// separa "cor de cinema" de "filtro por cima da tela".
//
// O pixel que sai do jogo está codificado em sRGB: uma curva de ~2.2 feita
// para distribuir 256 níveis onde o olho enxerga, não para descrever
// fótons. Contraste e saturação multiplicados EM CIMA dessa curva misturam
// tons que na luz real jamais se misturariam — e o resultado é chapado,
// uniforme, colado na frente da imagem. Era o que a versão anterior destes
// perfis fazia, e é a causa raiz da queixa.
//
// Decodificar antes e recodificar depois custa dois pow por pixel, e é a
// linha divisória entre graduação e filtro.
vec3 para_linear(vec3 c) {
    return mix(c / 12.92,
               pow((c + 0.055) / 1.055, vec3(2.4)),
               step(vec3(0.04045), c));
}

vec3 para_srgb(vec3 c) {
    c = max(c, 0.0);
    return mix(c * 12.92,
               1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055,
               step(vec3(0.0031308), c));
}

// Aproximação barata de sRGB->linear (erro < 1%). Usada só nas 32 amostras
// de borrão por pixel, onde o pow exato custaria caro e ninguém veria a
// diferença: é um borrão.
vec3 linear_rapido(vec3 c) {
    return c * c * (0.7532 + 0.2468 * c);
}

// ── Espaço de trabalho logarítmico ────────────────────────────────────
//
// Contraste aplicado em luz linear estoura as altas e esmaga as baixas,
// porque em linear uma parada de luz no alto ocupa metade do eixo e uma
// parada no pé ocupa migalhas. Câmera e mesa de correção trabalham em LOG
// exatamente por isso: lá toda parada ocupa a MESMA fatia, e o contraste
// passa a girar a imagem em torno de um pivô sem privilegiar ponta nenhuma.
//
// Faixa: 16 paradas, de 2^-12 a 2^+4. O piso 2^-12 vale 0.00024 em linear,
// que é ~1/255 em sRGB — o menor nível que 8 bits sabe representar. Cortar
// abaixo disso não perde nada que a tela pudesse mostrar.
const float LOG_BASE = 12.0;
const float LOG_FAIXA = 16.0;

vec3 para_log(vec3 c) {
    return (log2(max(c, exp2(-LOG_BASE))) + LOG_BASE) / LOG_FAIXA;
}

vec3 do_log(vec3 c) {
    return exp2(c * LOG_FAIXA - LOG_BASE);
}

// Contraste em torno de um pivô, dentro do log. O cinza médio (18% de
// reflectância, a carta cinza do fotógrafo) cai em 0.595 nesta codificação:
// girar em torno dali é o que mantém a exposição da cena de pé enquanto o
// contraste sobe. Pivô abaixo de 0.595 escurece a imagem inteira; acima,
// clareia.
vec3 contraste(vec3 c, float ganho, float pivo) {
    return (c - pivo) * ganho + pivo;
}

// ── Correção primária de três vias ────────────────────────────────────
//
// Lift / Gama / Ganho, o modelo de qualquer mesa de correção de cor.
// Cada operação pega naturalmente uma faixa da imagem:
//
//   lift   é uma SOMA, e soma pesa onde o sinal é pequeno   -> SOMBRAS
//   ganho  é um PRODUTO, e produto pesa onde ele é grande   -> ALTAS LUZES
//   gama   é um expoente, e expoente move o que está no meio -> MEIOS-TONS
//
// Substituiu o split-tone de dois pontos da versão anterior, que
// interpolava sombra->luz e por construção NÃO tinha como tocar o
// meio-tom sem arrastar as duas pontas junto. Metade do ar de filtro
// vinha dali: o tom vazava para a imagem inteira.
//
// O GANHO LEVA MÁSCARA, e sem ela o problema acima voltava por outra porta.
// Produto pesa mais nas altas, mas "mais" não é "só": medido, um ganho de
// (1.065, 1.005, 0.885) deixava o cinza de 50% a 0.064 do neutro. O olho
// não lê isso como luz quente, lê como a imagem inteira amarelada — que é o
// mesmo defeito de que o tom azulado das sombras foi acusado, virado do
// avesso. Restringir o ganho à faixa onde ele deve morar devolve o
// meio-tom, e é lá que estão as cores dos objetos.
//
// A faixa vai de 0.22 a 0.75 em LUZ LINEAR, que é de 54% a 89% de sinal em
// sRGB. Abaixo de 54% o ganho não toca em nada; acima de 89% age inteiro.
const float ALTA_INI = 0.22;
const float ALTA_FIM = 0.75;

// E O TOM NÃO TOCA O CINZA. É esta linha que separa graduação de filtro, e
// ela faltava — nenhum ajuste de quantidade resolvia, porque o problema não
// era quanto tom, era ONDE.
//
// Filtro é uma folha de cor na frente da tela. O que denuncia uma folha de
// cor não é o vermelho que ficou mais quente: é o CINZA que deixou de ser
// cinza. Concreto, névoa, fumaça, asfalto, HUD e texto são neutros, e num
// jogo isso é metade do quadro. Tingir esse meio-tom neutro é exatamente o
// que o olho reconhece na hora como "tem algo por cima da tela".
//
// Aqui o peso do tom é o croma que o pixel JÁ tem: neutro sai intacto,
// pixel já colorido recebe o tom inteiro. É o princípio do vibrance,
// aplicado ao balanço de cor em vez da saturação — e é o que deixa a
// folhagem ficar mais oliva sem que a pedra ao lado dela fique verde.
const float CROMA_INI = 0.030;
const float CROMA_FIM = 0.220;

vec3 lgg(vec3 c, vec3 lift, vec3 gama, vec3 ganho) {
    float alta = smoothstep(ALTA_INI, ALTA_FIM, dot(LUMA, c));
    vec3 tom = pow(max(c * mix(vec3(1.0), ganho, alta) + lift, 0.0), 1.0 / gama);

    float mx = max(c.r, max(c.g, c.b));
    float croma = (mx - min(c.r, min(c.g, c.b))) / max(mx, 1e-4);
    return mix(c, tom, smoothstep(CROMA_INI, CROMA_FIM, croma));
}

// ── Saturação ─────────────────────────────────────────────────────────
//
// Até onde vai "sombra", para o segundo passe de croma. O valor está em LUZ
// LINEAR, e essa distinção derrubou a versão anterior: lá o limiar era 0.16
// linear, que corresponde a 44% de sinal em sRGB. Ou seja, "sombra" cobria
// quase metade do quadro, e a dessaturação de sombra estava comendo a cor
// da imagem inteira — o jogo ficava azulado e apagado ao mesmo tempo, e a
// causa parecia ser o tom das sombras quando era o alcance dele.
//
// 0.020 linear é 15% de sinal em sRGB. Isso é sombra de verdade.
const float LIMIAR_SOMBRA = 0.020;

vec3 saturacao(vec3 c, float amt) {
    return mix(vec3(dot(LUMA, c)), c, amt);
}

// Vibrance, não saturação: mede o quanto o pixel JÁ é colorido e realça na
// razão inversa. O cinza lavado ganha muito, o vermelho saturado quase
// nada. Fórmula do SweetFX, e aplicada em espaço de tela e não em linear
// porque é lá que ela foi ajustada — em linear o mesmo número realça o
// dobro. Ver rice-vivido, que usa a mesma peça.
vec3 vibrance(vec3 c, float amt) {
    float luz = dot(LUMA, c);
    float mx = max(c.r, max(c.g, c.b));
    float mn = min(c.r, min(c.g, c.b));
    vec3 coef = vec3(-amt);
    vec3 peso = (sign(coef) * (mx - mn) - 1.0) * coef + 1.0;
    return mix(vec3(luz), c, peso);
}

// ── Curva de saída ────────────────────────────────────────────────────
//
// PÉ. Esta peça faltava, e a falta dela custou duas versões deste arquivo.
//
// Contraste em torno de um pivô é uma reta: tudo acima do pivô sobe, tudo
// abaixo DESCE, e desce tanto mais quanto mais fundo estiver. Quer dizer
// que todo ganho de contraste é pago com detalhe de sombra. A saída óbvia
// é baixar o pivô, mas isso clareia a imagem inteira — troca o problema de
// lugar em vez de resolvê-lo. Medido: para salvar a sombra só pelo pivô,
// os meios-tons iam a 75 nits contra os 54 corretos.
//
// O pé resolve porque age SÓ embaixo. Abaixo do calcanhar a reta vira
// curva de expoente < 1, que levanta a faixa onde o painel em modo Cinema
// deixa de separar níveis — e mapeia 0 em 0, então o preto absoluto
// continua absoluto. É a diferença entre abrir a sombra e pôr véu na tela.
//
// O peso da mistura é o próprio t: vale 0 no preto (onde a curva manda) e
// 1 no calcanhar (onde a reta volta a mandar), o que emenda as duas sem
// degrau. Toda curva de filme tem pé, ombro e uma reta entre os dois; aqui
// faltava justamente o pé.
vec3 pe(vec3 c, float calcanhar, float abertura) {
    vec3 t = min(c / calcanhar, 1.0);
    return mix(calcanhar * pow(t, vec3(abertura)), c, t);
}

// Ombro: acima do joelho a imagem deixa de bater no teto e passa a se
// aproximar dele por assíntota, como a emulsão faz. Sem isto, contraste
// alto transforma toda fonte de luz num disco branco chapado — e a
// halação, que SOMA energia, estouraria sozinha.
vec3 ombro(vec3 c, float joelho) {
    vec3 e = max(c - joelho, 0.0);
    return min(c, vec3(joelho)) + (1.0 - joelho) * (e / (e + (1.0 - joelho)));
}

// ── Ótica ─────────────────────────────────────────────────────────────
//
// Borrão de 16 amostras em espiral de ângulo áureo. Com tão poucos pontos,
// uma grade regular deixaria padrão visível nas altas luzes; o ângulo
// áureo (2.39996 rad) é a distribuição que menos se repete. O raio cresce
// com sqrt(i/n) para que as amostras cubram o disco por igual em vez de se
// amontoarem no centro.
//
// Devolve luz aproximadamente linear.
vec3 borrar(vec2 uv, float raio) {
    vec2 px = raio / vec2(textureSize(tex, 0));
    vec3 soma = vec3(0.0);
    for (int i = 0; i < 16; i++) {
        float a = float(i) * 2.3999632;
        float r = sqrt((float(i) + 0.5) / 16.0);
        soma += linear_rapido(texture(tex, uv + vec2(cos(a), sin(a)) * r * px).rgb);
    }
    return soma / 16.0;
}

// Halação. No filme fotoquímico a luz forte atravessa a emulsão, reflete no
// suporte e volta, espalhando um halo em volta das altas luzes. O halo é
// AVERMELHADO porque o vermelho é o comprimento de onda que a camada
// anti-halo retém pior — não é escolha estética, é a física do material.
//
// É o efeito que o olho lê como "isto foi filmado". Nenhuma curva de cor
// sozinha o produz, e por isso nenhuma versão anterior destes perfis
// chegava perto de parecer cinema: faltava a ótica, não a cor.
vec3 halacao(vec3 borrao, float limiar, vec3 tinta) {
    return max(borrao - limiar, 0.0) * tinta;
}

// Aberração cromática: a lente não foca os três comprimentos de onda no
// mesmo ponto, e o erro cresce com o quadrado da distância ao eixo. Aqui
// vale menos de um pixel na borda e ZERO no centro — o bastante para o
// olho ler "lente", pouco o bastante para não borrar mira nem legenda.
vec3 ler(vec2 uv, float pixels) {
    vec2 px = 1.0 / vec2(textureSize(tex, 0));
    vec2 d = uv - 0.5;
    float r2 = dot(d, d) * 4.0;
    vec2 off = normalize(d + 1e-6) * r2 * pixels * px;
    return vec3(texture(tex, uv + off).r,
                texture(tex, uv).g,
                texture(tex, uv - off).b);
}

// Vinheta. Duas correções em relação à versão anterior:
//
//  1. A forma vem da geometria REAL da tela (textureSize), não de um 0.52
//     escrito à mão. Numa 21:9 a vinheta circular fecha nas laterais e o
//     jogo passa a ser visto por um túnel.
//  2. Ela tira CROMA junto com a luz. Lente de verdade perde os dois na
//     borda; só escurecer lê como mancha preta colada no canto — que é
//     outra parte do ar de "filtro".
//
// Devolve o fator de luz; o croma sai no `main`.
float vinheta(vec2 uv, float forca, float raio) {
    vec2 s = vec2(textureSize(tex, 0));
    vec2 d = (uv - 0.5) * vec2(1.0, 1.2 / (s.x / s.y));
    return 1.0 - forca * smoothstep(raio, 0.62, length(d));
}

// Bleach bypass: no laboratório, pular o branqueamento deixa a prata no
// negativo JUNTO com a cor. Sai contraste alto e croma baixo ao mesmo
// tempo — que é o contrário do que qualquer controle de saturação sabe
// fazer, porque saturação mexe só no croma. Overlay da luminância sobre a
// própria imagem é a reprodução digital padrão do processo.
vec3 sobrepor(vec3 base, vec3 cima) {
    return mix(2.0 * base * cima,
               1.0 - 2.0 * (1.0 - base) * (1.0 - cima),
               step(vec3(0.5), base));
}

// ── Painel ────────────────────────────────────────────────────────────
//
// ESTA É A PEÇA QUE FAZ O PRETO VOLTAR A EXISTIR.
//
// O modo Cinema deste monitor segue a BT.1886, gama ~2.4 — o padrão de
// masterização de vídeo. O sinal que o jogo manda é sRGB, gama ~2.2. Quem
// manda 2.2 para uma tela em 2.4 vê TUDO abaixo do meio-tom mais escuro do
// que deveria, e o erro cresce quanto mais escuro o pixel: em 20% de sinal
// a perda já é de um terço.
//
// Somado a um painel VA de 250 nits, é literalmente por isso que "o preto
// está quase invisível". Nenhum ajuste de sombra dentro do shader resolvia,
// porque o problema estava DEPOIS do shader.
//
// Corrigir é elevar o sinal à razão entre as duas gamas. Se um dia trocar
// o monitor para o modo Padrão/sRGB, ponha GAMA_TELA = 2.2 e esta função
// vira identidade.
const float GAMA_TELA = 2.4;
const float GAMA_FONTE = 2.2;

vec3 compensar_tela(vec3 c) {
    return pow(max(c, 0.0), vec3(GAMA_FONTE / GAMA_TELA));
}

// Ruído branco de um hash. Serve ao grão e ao dither.
float ruido(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// ══════════════════════════════════════════════════════════════════════
//  FIM DA BIBLIOTECA
// ══════════════════════════════════════════════════════════════════════

// ── Só deste perfil ───────────────────────────────────────────────────

// Curva inteira (contraste em log + pé) numa cor ou, com vec3(Y), na luz.
vec3 curva(vec3 c) {
    return pe(do_log(contraste(para_log(c), CONTRASTE, PIVO)), CALCANHAR, ABERTURA_PE);
}

// OKLab: L é a claridade percebida e o ângulo de (a, b) é o matiz. Mexer em
// um não arrasta o outro, que é o que permite tirar o azul sem escurecer.
vec3 para_oklab(vec3 c) {
    vec3 q = vec3(dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)),
                  dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)),
                  dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005)));
    q = pow(max(q, 0.0), vec3(1.0 / 3.0));
    return vec3(dot(q, vec3(0.2104542553,  0.7936177850, -0.0040720468)),
                dot(q, vec3(1.9779984951, -2.4285922050,  0.4505937099)),
                dot(q, vec3(0.0259040371,  0.7827717662, -0.8086757660)));
}

vec3 do_oklab(vec3 o) {
    vec3 q = vec3(o.x + 0.3963377774 * o.y + 0.2158037573 * o.z,
                  o.x - 0.1055613458 * o.y - 0.0638541728 * o.z,
                  o.x - 0.0894841775 * o.y - 1.2914855480 * o.z);
    q = q * q * q;
    return vec3(dot(q, vec3( 4.0767416621, -3.3077115913,  0.2309699292)),
                dot(q, vec3(-1.2684380046,  2.6097574011, -0.3413193965)),
                dot(q, vec3(-0.0041960863, -0.7034186147,  1.7076147010)));
}

// Peso de um pixel numa família de matiz: 1 no centro, 0 fora da largura,
// sem degrau. `n` é a direção (cos, sin) do matiz do pixel.
float familia(vec2 n, float graus, float largura) {
    float r = radians(graus);
    return smoothstep(cos(radians(largura)), 1.0, dot(n, vec2(cos(r), sin(r))));
}

// Tira o véu azul do quase preto sem apagar cor. Não é dessaturação: é um limiar
// macio só no lado azul do eixo b. O primeiro tanto de azul some e o resto
// passa, então o preto fica neutro e a pedra fria da noite continua azul. Quem tem verde ou
// vermelho de verdade (|a| alto) ou muita cor fica de fora: a versão anterior
// cortava uma FAIXA DE MATIZ, e a névoa verde-água das carcaças ia junto.
vec3 tirar_veu(vec3 c) {
    vec3 o = para_oklab(c);
    float t = VEU_SOMBRA * (1.0 - smoothstep(VEU_INI, VEU_FIM, o.x));
    t *= 1.0 - smoothstep(0.016, 0.038, abs(o.y));
    t *= 1.0 - smoothstep(0.020, 0.050, length(o.yz));
    float x = max(-o.z, 0.0);
    float r = sqrt(x * x + t * t) - t;
    // Só no azul quase puro o verde vai junto, senão o céu cinza sai esverdeado.
    float puro = smoothstep(0.650, 0.920, x / max(length(o.yz), 1e-5));
    o.y *= mix(1.0, r / max(x, 1e-5), puro);
    o.z = max(o.z, 0.0) - r;
    return max(do_oklab(o), 0.0);
}

// Cor viva. O ganho depende de QUANTA cor o pixel tem, nunca de qual: é o que
// impede um matiz de ficar cinza ao lado dos outros. Vermelho e verde levam um
// extra; nenhum matiz leva corte.
vec3 krat(vec3 c) {
    vec3 o = para_oklab(c);
    float C = length(o.yz);
    vec2  n = o.yz / max(C, 1e-5);

    float k = mix(VIVO_FRACO, VIVO_FORTE, smoothstep(0.020, 0.140, C));
    k = mix(1.0, k, smoothstep(0.002, 0.010, C));  // cinza puro não ganha cor
    k *= mix(1.0, VERMELHO, familia(n, 22.0, 40.0) * smoothstep(0.010, 0.050, C));
    k *= mix(1.0, FRIO, familia(n, 170.0, 80.0) * smoothstep(0.080, 0.220, o.x));
    k *= mix(SOMBRA_CROMA, 1.0, smoothstep(0.060, 0.300, o.x));
    C *= k;

    // Compressão: a cor se aproxima do teto em vez de estourar em chapado.
    float e = max(C - CROMA_JOELHO, 0.0);
    float f = CROMA_TETO - CROMA_JOELHO;
    C = min(C, CROMA_JOELHO) + f * (1.0 - exp(-e / f));
    o.x *= 1.0 - DENSIDADE * smoothstep(0.100, 0.260, C);

    // Fora do sRGB (o verde-água escuro chega lá logo): volta em direção ao
    // cinza de mesma luz, o que mantém o matiz. Cortar o canal o mudaria. O que
    // não coube volta como luz: mais claro, o mesmo matiz aceita mais cor.
    vec3 r = do_oklab(vec3(o.x, n * C));
    float y = max(dot(LUMA, r), 1e-6);
    float m = min(r.r, min(r.g, r.b));
    float s = m < 0.0 ? y / (y - m) : 1.0;  // quanto da cor coube
    return mix(vec3(y), r, s) * (1.0 + LUZ_DA_COR * (1.0 - s));
}

void main() {
    vec2 uv = v_texcoord;

    // ── 1. Leitura ────────────────────────────────────────────────────
    vec3 c = ler(uv, ABERRACAO);

    // Dois borrões: um largo para a halação, um estreito para a clareza.
    // São 32 buscas de textura por pixel; num painel de 3440x1440 a 100 Hz
    // isso é fração do que a GPU faz por quadro. O custo real deste shader
    // não está aqui, está em desligar o scanout direto — e esse já era
    // pago pela versão anterior.
    vec3 largo    = borrar(uv, HAL_RAIO);
    vec3 estreito = borrar(uv, CLAREZA_RAIO);

    // ── 2. Luz linear ─────────────────────────────────────────────────
    //
    // A exposição mora AQUI, e só aqui. Na versão anterior o escuro vinha
    // de um `c *= 0.84` no fim, em espaço de tela: é a maneira mais crua
    // possível de escurecer, porque derruba a sombra na mesma proporção
    // em que derruba o céu — e a sombra é quem não tinha folga. Agora o
    // escuro vem da curva e da cor; a exposição fica perto de 1.0.
    c = para_linear(c) * EXPOSICAO;
    largo    *= EXPOSICAO;
    estreito *= EXPOSICAO;

    // ── 3. Clareza (contraste local) ──────────────────────────────────
    //
    // Soma de volta a diferença entre a imagem e uma versão borrada dela.
    // É o que dá volume — separa o personagem do fundo, faz a folhagem ter
    // camadas — SEM mexer no contraste global, que é justamente quem
    // esmaga a sombra. Antes, "mais dramático" só podia ser pedido subindo
    // o contraste global, e cada pedido custava detalhe de sombra.
    //
    // O DETALHE É UMA RAZÃO, NÃO UMA DIFERENÇA, e a versão anterior errou
    // aqui — foi o que deixou o contorno preto grosso em volta do texto.
    //
    // Unsharp clássico soma `c - borrão` em luz linear. Do lado escuro de
    // uma borda de texto isso é uma SUBTRAÇÃO de valor absoluto: tirar
    // 0.026 de um pixel que vale 0.010 zera o pixel. O resultado é um anel
    // de preto puro colado na letra, e nenhum limitador salva, porque o
    // pixel escuro simplesmente não tem de onde tirar.
    //
    // Em paradas de luz o mesmo detalhe é proporcional: 10% é 10% tanto no
    // branco quanto na sombra, e por construção nada pode chegar a zero.
    // O limitador então corta só o exagero das bordas de alto contraste.
    // Medido: textura de 5% mantém quase toda a força, borda de texto cai
    // de 13% para 6.7% — visível como volume, não como contorno.
    vec3 detalhe = log2(max(c, 1e-4)) - log2(max(estreito, 1e-4));
    detalhe /= 1.0 + abs(detalhe) * LIMITE_CLAREZA;
    c *= exp2(detalhe * CLAREZA);

    // ── 4. Halação ────────────────────────────────────────────────────
    c += halacao(largo, HAL_LIMIAR, HAL_TINT) * HALACAO;

    // ── 4b. Véu azul ──────────────────────────────────────────────────
    //
    // Antes do contraste, porque é ele quem transforma azul fraco em mancha.
    // Primeiro se acha o neutro, depois se dá o visual.
    c = tirar_veu(max(c, 0.0));

    // ── 5. Contraste em log, e o pé que paga a conta dele ─────────────
    //
    // Na luminância, com um resto por canal. A escala f(Y)/Y muda a luz e
    // preserva a razão entre os canais, então a sombra desce sem ganhar cor.
    float y = max(dot(LUMA, c), 1e-5);
    c = mix(c * (curva(vec3(y)).r / y), curva(c), CURVA_POR_CANAL);

    // ── 6. Luz do lampião ─────────────────────────────────────────────
    c = lgg(c, LIFT, GAMA, GANHO);

    // ── 7. Cor viva ──────────────────────────────────────────────────
    c = krat(c);

    // ── 8. Ombro e volta para espaço de tela ──────────────────────────
    c = para_srgb(ombro(c, JOELHO));

    // ── 9. Acabamento em espaço de tela ───────────────────────────────
    float v = vinheta(uv, VINHETA, VIN_RAIO);
    c = saturacao(c, mix(1.0 - VIN_CROMA, 1.0, v)) * v;

    // ── 10. Preto e painel ────────────────────────────────────────────
    //
    // PISO É ZERO, e a primeira versão desta refatoração errou aqui.
    //
    // O raciocínio de lá era o do negativo fotográfico, que nunca é
    // totalmente opaco. Mas o negativo é atravessado por um projetor de
    // 10000 nits; este painel tem 250, e o preto dele já emite 0.083 nits
    // sozinho. Um piso de 0.024 punha 0.42 nits de luz em CADA pixel da
    // tela — cinco vezes o preto do painel, espalhado por tudo. Isso não é
    // sombra com desenho, é véu, e foi o que lavou a imagem inteira: o
    // contraste entre 5% e 50% de sinal caiu de 158x (o correto) para 66x.
    //
    // Quem devolve detalhe de sombra é a compensação de gama abaixo, que
    // mapeia 0 em 0 — preto absoluto continua absoluto. A constante fica
    // aqui porque é o botão certo caso um jogo específico precise, mas o
    // valor certo para esta tela é zero.
    c = PISO + c * (1.0 - PISO);
    c = compensar_tela(c);

    // ── 11. Grão ──────────────────────────────────────────────────────
    //
    // Duas coisas o separam de "ruído por cima da tela":
    //
    //   · vive nos MEIOS-TONS. A prata satura no branco e rareia no preto,
    //     então grão de amplitude constante entrega na hora que é digital.
    //     O peso 4*l*(1-l) vale 1 no meio-tom e 0 nas duas pontas.
    //   · é monocromático. Grão colorido é ruído de sensor, não de filme.
    //
    // A distribuição é triangular (soma de dois uniformes), que é a que
    // reproduz a nuvem de grãos; um uniforme só parece chuvisco de TV.
    //
    // A SEMENTE INCLUI A LUMINÂNCIA DO PIXEL, e não o tempo. O caminho
    // óbvio seria `time`, mas o Hyprland recusa o shader que o use sem
    // damage tracking desligado, e desligá-lo faz a GPU redesenhar a tela
    // inteira todo quadro. Semeado pelo conteúdo, o grão fica parado em
    // tela parada — onde ninguém repara — e se renova a cada mudança de
    // luminância, que é exatamente quando o olho notaria um padrão fixo.
    float l = dot(LUMA, c);
    vec2 semente = gl_FragCoord.xy + floor(l * 255.0) * 7.31;
    float g = ruido(semente) + ruido(semente + 19.19) - 1.0;
    c += g * GRAO * 4.0 * l * (1.0 - l);

    // ── 12. Dither ────────────────────────────────────────────────────
    //
    // A graduação produz gradientes que 8 bits não representam, e um painel
    // VA os mostra como faixas concêntricas — céu e neblina são onde
    // aparece. Meio nível de ruído antes do arredondamento troca a faixa
    // por textura que o olho não resolve. Custa um hash e resolve um
    // artefato que nenhum ajuste de cor resolveria.
    c += (ruido(gl_FragCoord.xy * 1.618 + 7.0) - 0.5) / 255.0;

    fragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
