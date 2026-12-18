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

## Recursos

- Carregue arquivos MIDI e visualize/reproduza as notas na grade selecionada.
- Escolha entre os layouts Keyboard, Keyboard Cromatic, Keyboard Interval 7/5, Keyboard Vertical e Guitar em afinações EADGBE, DADGBE ou DGDGBD. Os mapeamentos continuam desacoplados nos arquivos JSON.
- Ajuste o tom sem limite prático pelo controle Tone; `Page Up` e `Page Down` alteram semitons e `Alt` adiciona uma oitava.
- Em layouts de teclado, com Num Lock ativo, use Numpad 1–9 para alternar intervalos de acordes de 1 a 9 semitons. Com Num Lock desligado, essas teclas tocam as notas mapeadas. Page Up/Page Down continuam sendo atalhos exclusivos para alterar o tom.
- Selecione formas de onda clássicas ou timbres sintetizados em tempo real por Web Audio: Piano, Electric piano, Marimba, Bell, Flute, Strings, Plucked guitar e Warm pad. Os novos timbres usam harmônicos, filtros e envelopes programáticos; nenhum arquivo de áudio externo é necessário.
- O controle Sustain mantém uma nota pelo tempo configurado em Duration. Desativado, cada instrumento usa sua duração padrão.
- Ative Hold para manter a nota enquanto a tecla do computador ou o botão da grade estiver pressionado; ao soltar, a nota termina com o release do instrumento. Hold tem prioridade sobre Sustain.
- Alterne entre temas claro e escuro; a preferência é salva localmente.
- Use `Space` para reproduzir/pausar e `Ctrl` + setas para navegar pelas notas do MIDI.
