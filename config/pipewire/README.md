# Fone SHP300 no PipeWire

Duas saídas para o mesmo fone, cada uma um filter-chain (`systemctl --user restart filter-chain`):

| Saída | Arquivo | Para quê |
|---|---|---|
| **SHP300 EQ** | `filter-chain.conf.d/shp300.conf` + `eq/shp300.txt` | dia a dia: música, vídeo, voz |
| **SHP300 Gaming** | `filter-chain.conf.d/shp300-gaming.conf` + `eq/shp300-gaming.txt` | jogo: 7.1 virtual, compressor e limitador |

`SUPER+ALT+2` (`bin/saida-som-toggle`) cicla Fone SHP300 → Caixas (HDMI) → SHP300 Gaming.

## SHP300 Gaming

jogo em 7.1 → som 3D (HRIR `atmos` do HeSuVi) → EQ de jogo → compressor (sobe sons baixos) → limitador (-1 dBFS, não estoura)

- Jogo estéreo entra só nas duas caixas virtuais da frente (sem upmix): o som sai do meio da cabeça.
- O EQ de jogo é o do dia a dia com 100 Hz +2 (era +3) e 2,2 kHz -1 (era -2): menos embolo, passos e vozes mais à frente.
- O `atmos` foi o HRIR que menos muda o timbre (±2 dB medidos); o `gsx` escurece 6–12 kHz em ~7 dB.

Instalação (os arquivos ficam ligados a esta pasta por symlink):

```bash
sudo pacman -S --needed swh-plugins          # compressor sc4 e fast_lookahead_limiter
mkdir -p ~/.config/pipewire/{eq,hrir,filter-chain.conf.d}
ln -s "$PWD"/eq/*.txt ~/.config/pipewire/eq/
ln -s "$PWD"/filter-chain.conf.d/*.conf ~/.config/pipewire/filter-chain.conf.d/
# HRIR (não vai no repo): HeSuVi_2.0.0.1.exe do sourceforge.net/projects/hesuvi
7z e HeSuVi_2.0.0.1.exe 'HeSuVi/hrir/atmos.wav' -o ~/.config/pipewire/hrir/
systemctl --user restart filter-chain
```

Os caminhos dentro das confs são relativos ao `$HOME`, onde o `filter-chain.service` roda.
`target.object` aponta para a saída analógica da placa (ALC897); troque se o fone estiver em outra.
