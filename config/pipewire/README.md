# Fone SHP300 no PipeWire

Duas saídas para o mesmo fone, cada uma um filter-chain (`systemctl --user restart filter-chain`):

| Saída | Arquivo | Para quê |
|---|---|---|
| **SHP300 EQ** | `filter-chain.conf.d/shp300.conf` + `eq/shp300.txt` | dia a dia: música, vídeo, voz |
| **SHP300 Gaming** | `filter-chain.conf.d/shp300-gaming.conf` + `eq/shp300-gaming.txt` | jogo de imersão (Alien: Isolation e afins): 7.1 virtual, LFE +6 dB, compressor leve, limitador |

`SUPER+ALT+2` (`bin/saida-som-toggle`) cicla Fone SHP300 → Caixas (HDMI) → SHP300 Gaming.

## SHP300 Gaming

jogo em 7.1 → som direto (downmix estéreo) + som 3D (HRIR seco do HeSuVi, `hrir/atual.wav`) → EQ → compressor leve → limitador (-1 dBFS)

Feito para imersão de cinema, não para competição: silêncio silencioso, susto com pancada, grave com peso, som perto do ouvido.

- **Quanto 3D: `shp300-3d 0..100`** muda ao vivo e salva na conf (padrão 55, escolhido de ouvido). 0 = o fone normal com grave de cinema.
  A 35%: do médio para cima fica a ±1,6 dB do SHP300 EQ (sem som de cano: o direto vai 4 amostras atrasado para somar em fase).
- 3D padrão: `dh-seco` (Dolby Headphone sem a sala). As versões com sala (`dh+`, `atmos`) deixavam tudo longe e abafado;
  o `atmos` ainda tem +3,5/+5 dB em 6,4/10 kHz (chiado). Outros em `hrir/`: `atmos-seco`, `gsx-seco`, `cmss_game-seco`.
  Os `-seco` vêm dos arquivos "-" do HeSuVi (7 canais, lado direito espelhado para 14).
  Trocar: `ln -sfn gsx-seco.wav ~/.config/pipewire/hrir/atual.wav && systemctl --user restart filter-chain`
- Respostas ao impulso gravadas pelo HeSuVi, não o motor do Dolby: dão a virtualização 7.1, sem canais de altura.
- LFE +6 dB no 3D e +3 dB no direto. EQ: curva do SHP300 EQ + prateleira +3 dB abaixo de 140 Hz.
- **Volume do perfil: `shp300-3d ganho 0..12`** (padrão 6 dB, o Makeup do compressor). Compressor: -14 dB, 1,5:1, ataque 30 ms. Limitador: -1 dBFS, soltura 0,12 s.

Instalação (os arquivos ficam ligados a esta pasta por symlink):

```bash
sudo pacman -S --needed swh-plugins          # compressor sc4 e fast_lookahead_limiter
mkdir -p ~/.config/pipewire/{eq,hrir,filter-chain.conf.d}
ln -s "$PWD"/eq/*.txt ~/.config/pipewire/eq/
ln -s "$PWD"/filter-chain.conf.d/*.conf ~/.config/pipewire/filter-chain.conf.d/
# HRIR (não vai no repo): HeSuVi_2.0.0.1.exe do sourceforge.net/projects/hesuvi
7z e HeSuVi_2.0.0.1.exe 'HeSuVi/hrir/dh-.wav' -o /tmp/hesuvi/
# dh-.wav tem 7 canais: espelhar para 14 (ordem HeSuVi: 0..6 = lado esquerdo, 7..13 = os mesmos de novo)
sox /tmp/hesuvi/dh-.wav ~/.config/pipewire/hrir/dh-seco.wav remix 1 2 3 4 5 6 7 1 2 3 4 5 6 7
ln -s dh-seco.wav ~/.config/pipewire/hrir/atual.wav
systemctl --user restart filter-chain
```

Os caminhos dentro das confs são relativos ao `$HOME`, onde o `filter-chain.service` roda.
`target.object` aponta para a saída analógica da placa (ALC897); troque se o fone estiver em outra.

## Níveis (2026-12-10)

A saída da placa (ALC897) fica em **100%**, e os "SHP300 … Output" do painel (seção SOURCES) também:
esses controles ficam DEPOIS do limitador, então acima de 100% o estouro volta. Volume a mais se pede
no perfil: no SHP300 EQ pelo pré-ganho (`Mult`), no Gaming por `shp300-3d ganho`.

- Antes a placa ficava em 70% (-9,3 dB) e o SHP300 EQ compensava com +1,1 dB digital: o grave do EQ levava
  os picos acima de 0 dBFS e estourava em jogo.
- SHP300 EQ: pré-ganho 0.587 (-4,6 dB, já com os +3,6 dB que estavam nos 115% do Output) + limitador a -1 dBFS
  (transparente: com o mesmo pré-ganho, mediu igual sem ele).
- O `retorno-voz` vai direto na placa, por isso caiu de 250% para 175%.

Medido com teste de jogo (ambiente a -35 dBFS + explosão com pico em 0 dBFS), todos os volumes em 100%:

| | ambiente | explosão (RMS) | pico |
|---|---|---|---|
| SHP300 EQ | -36,6 | -15,4 | -3,5 |
| SHP300 Gaming (3D 50%, ganho 9,6) | -23,3 | -9,3 | -1,0 |

Ao medir numa instância de teste, force os volumes dos nós de teste para 100%: o WirePlumber restaura
volumes salvos pelo nome do nó (o sink de teste do Gaming voltou em 65% e enganou uma rodada).
