# Piano App

Aplicação desktop de piano construída com React, TypeScript e pywebview. Ao iniciar o app, o `main.py` executa `react-scripts build` e abre o resultado em uma janela nativa; não é necessário compilar a interface manualmente.

## Requisitos

- Python 3.10+
- Node.js e npm
- Dependências Python listadas em `requirements.txt`

Instale as dependências e inicie o app:

```bash
python -m pip install -r requirements.txt
cd deploy && npm install && cd ..
python main.py
```

O build é gerado em `deploy/build` automaticamente a cada inicialização.

## Executáveis single-file

Os scripts compilam a interface React e empacotam o app e os ícones derivados de `assets/icon.svg` no diretório `build/`.

- Linux: execute `./build_linux.sh`. Requer Node.js/npm, Python com `venv`, PyInstaller (instalado pelo script), GTK 3 e WebKit2GTK 4.1. Em Ubuntu/Debian, instale `python3-gi`, `python3-gi-cairo`, `gir1.2-gtk-3.0` e `gir1.2-webkit2-4.1` antes de compilar.
- Windows: execute `./build_windows.sh` em Git Bash, MSYS2 ou Cygwin no próprio Windows; cross-compilação a partir do Linux não é suportada. Requer Node.js/npm, Python e o runtime Microsoft Edge WebView2.

O executável Linux será `build/PianoApp`; no Windows, `build/PianoApp.exe`. O GTK/WebKit2GTK no Linux e o runtime WebView2 no Windows são dependências do sistema e não são incorporados ao executável.

## Recursos

- Carregue arquivos MIDI e visualize/reproduza as notas na grade selecionada.
- Escolha entre os layouts Keyboard, Keyboard Cromatic, Keyboard Interval 7/5, Keyboard Vertical e Guitar em afinações EADGBE, DADGBE ou DGDGBD. Os mapeamentos continuam desacoplados nos arquivos JSON.
- Ajuste o tom sem limite prático pelo controle Tone; `Page Up` e `Page Down` alteram semitons e `Alt` adiciona uma oitava.
- Em layouts de teclado, com Num Lock ativo, use Numpad 1–9 para alternar intervalos de acordes de 1 a 9 semitons. Com Num Lock desligado, essas teclas tocam as notas mapeadas. Page Up/Page Down continuam sendo atalhos exclusivos para alterar o tom.
- Selecione formas de onda clássicas ou timbres sintetizados em tempo real por Web Audio: Piano, Electric piano, Marimba, Bell, Flute, Strings, Plucked guitar e Warm pad. Os novos timbres usam harmônicos, filtros e envelopes programáticos; nenhum arquivo de áudio externo é necessário.
- O controle Sustain mantém uma nota pelo tempo configurado em Duration (padrão inicial: ligado, 5 segundos). Desativado, cada instrumento usa sua duração padrão.
- Ative Hold para manter a nota enquanto a tecla do computador ou o botão da grade estiver pressionado; ao soltar, a nota termina com o release do instrumento. Hold tem prioridade sobre Sustain.
- Alterne entre temas claro e escuro; a preferência é salva localmente.
- Use `Space` para reproduzir/pausar e `Ctrl` + setas para navegar pelas notas do MIDI.
