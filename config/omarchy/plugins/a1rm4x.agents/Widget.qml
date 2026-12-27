import QtQuick
import "file:///usr/share/omarchy/shell/plugins/agents" as Omarchy

// O arquivo não pode se chamar Panel.qml: confunde com o do Omarchy e não carrega.
//
// O painel Agents do próprio Omarchy, sem copiar nada: continua recebendo as
// atualizações. A única diferença é o ícone, que no original troca de cor
// quando um limite passa de 90%. O uso continua à vista dentro do painel.
Omarchy.Panel {
  id: root

  Component.onCompleted: {
    for (var i = 0; i < children.length; i++)
      if (children[i].useActiveColor !== undefined) children[i].useActiveColor = false
  }
}
