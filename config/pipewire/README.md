# Fone SHP300 no PipeWire

Duas saídas para o mesmo fone, cada uma um filter-chain (`systemctl --user restart filter-chain`):

| Saída | Arquivo | Para quê |
|---|---|---|
| **SHP300 EQ** | `filter-chain.conf.d/shp300.conf` + `eq/shp300.txt` | dia a dia: música, vídeo, voz |
| **SHP300 Gaming** | `filter-chain.conf.d/shp300-gaming.conf` + `eq/shp300-gaming.txt` | jogo de imersão (Alien: Isolation e afins): 7.1 virtual, LFE +6 dB, compressor leve, limitador |

`SUPER+ALT+2` (`bin/saida-som-toggle`) cicla Fone SHP300 → Caixas (HDMI) → SHP300 Gaming.

## SHP300 Gaming

jogo em 7.1 → som 3D (HRIR do HeSuVi, `hrir/atual.wav`) → EQ do SHP300 → compressor leve → limitador (-1 dBFS, não estoura)

Feito para imersão, não para competição: o silêncio continua silencioso e o susto chega com pancada.

- Jogo estéreo entra só nas duas caixas virtuais da frente (sem upmix): o som sai do meio da cabeça.
- LFE (canal de grave do jogo) +6 dB nos mixers (`Gain 4`).
- EQ: a curva do SHP300 EQ + grave de cinema (+4 dB abaixo de 140 Hz). Contra o SHP300 EQ: grave +3 a +4 dB, médios iguais, 8 kHz -4,7 dB (sem chiado).
- Compressor: -14 dB, 1,5:1, ataque 30 ms, +3 dB. Limitador: -1 dBFS, soltura 0,12 s.
- `hrir/atual.wav` é um link: `dh+` (padrão, Dolby Headphone: agudo macio, um pouco de sala), `atmos` (chiado: +3,5/+5 dB em 6,4/10 kHz), `cmss_game`, `gsx` (escurece 6–12 kHz ~7 dB).
  São respostas ao impulso gravadas pelo HeSuVi, não o motor do Dolby: dão a virtualização 7.1, sem canais de altura.
  Trocar: `ln -sfn atmos.wav ~/.config/pipewire/hrir/atual.wav && systemctl --user restart filter-chain`

Instalação (os arquivos ficam ligados a esta pasta por symlink):

```bash
sudo pacman -S --needed swh-plugins          # compressor sc4 e fast_lookahead_limiter
mkdir -p ~/.config/pipewire/{eq,hrir,filter-chain.conf.d}
ln -s "$PWD"/eq/*.txt ~/.config/pipewire/eq/
ln -s "$PWD"/filter-chain.conf.d/*.conf ~/.config/pipewire/filter-chain.conf.d/
# HRIR (não vai no repo): HeSuVi_2.0.0.1.exe do sourceforge.net/projects/hesuvi
7z e HeSuVi_2.0.0.1.exe 'HeSuVi/hrir/atmos.wav' 'HeSuVi/hrir/dh+.wav' -o ~/.config/pipewire/hrir/
ln -s dh+.wav ~/.config/pipewire/hrir/atual.wav
systemctl --user restart filter-chain
```

Os caminhos dentro das confs são relativos ao `$HOME`, onde o `filter-chain.service` roda.
`target.object` aponta para a saída analógica da placa (ALC897); troque se o fone estiver em outra.

## Níveis (2026-12-10)

A saída da placa (ALC897) fica em **100%**; o volume se controla só nas saídas do fone (painel/teclas).
Antes ela ficava em 70% (-9,3 dB) e o SHP300 EQ compensava com +1,1 dB digital: o grave do EQ
levava os picos a +7 dBFS e estourava em jogo. Agora o pré-ganho do SHP300 EQ é 0.388 (-8,2 dB):
mesmo volume no ouvido, sem estouro. O `retorno-voz` vai direto na placa, por isso caiu de 250% para 175%.

Medido com teste de jogo (ambiente a -35 dBFS + explosão com pico em 0 dBFS):

| | ambiente | explosão (RMS) | pico |
|---|---|---|---|
| SHP300 EQ | -35,4 | -14,2 | -2,3 |
| SHP300 Gaming | -30,2 | -11,7 | -1,0 |
