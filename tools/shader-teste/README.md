# Teste de shader fora da tela

Roda o `.frag` do Hyprland numa GPU sem janela (EGL) e mede o resultado. Precisa de `moderngl`, `numpy` e `pillow` num venv.

- `hue.py a.frag b.frag`: ganho de cor por matiz, em três níveis de luz. Um matiz muito abaixo dos vizinhos vira cinza no jogo.
- `varre.py a.frag ...`: o mesmo com POUCA cor e no escuro (pedra, noite, névoa), onde o jogo vive. Nenhum valor deve ficar abaixo de ~1.
- `rend.py saida/ a.frag b.frag -- imagem.png ...`: aplica cada shader nas imagens, salva e mede sombra azulada, vermelho e preto.
- `onde.py saida/ nome ...`: nas imagens do `rend.py`, em que faixa de claridade estão o verde e o azul e quanto de cor sobra em cada versão.

O `grim` captura a tela sem o shader, então um print do jogo serve direto como entrada.
