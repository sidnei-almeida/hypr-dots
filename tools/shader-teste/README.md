# Teste de shader fora da tela

Roda o `.frag` do Hyprland numa GPU sem janela (EGL) e mede o resultado. Precisa de `moderngl`, `numpy` e `pillow` num venv.

- `hue.py a.frag b.frag`: ganho de cor por matiz, em três níveis de luz. Um matiz muito abaixo dos vizinhos vira cinza no jogo.
- `rend.py saida/ a.frag b.frag -- imagem.png ...`: aplica cada shader nas imagens, salva e mede sombra azulada, vermelho e preto.

O `grim` captura a tela sem o shader, então um print do jogo serve direto como entrada.
