# IASD Central Monte Carmelo — Sermões 3D

Biblioteca de sermões web do Culto Divino. Projeto independente do EVA Insights.

## Apresentações

- **26/12/2026 — Quando Deus transforma quem somos** (Gênesis 32:22–32), Rodnney C. Machado.

Abra `index.html` ou `sermoes/2026-12-26-jaco/index.html`. Cada apresentação gerada é um HTML autocontido, com o motor Three.js incorporado: não precisa de servidor, internet ou CDN para ser apresentada. As cenas são ilustrações tridimensionais estilizadas, não reconstruções históricas exatas.

## Controles
| Tecla | Ação |
|---|---|
| ← / → / PageUp / PageDown / Espaço | Navegação |
| F | Tela cheia |
| P | Modo pregador (janela separada com roteiro completo e cronômetro) |
| G | Seletor de slides |
| B | Tela preta / retornar |
| M | Pausar / retomar movimento |
| Home / End | Primeiro / último slide |

Para evitar que notas apareçam no telão, abra P e mova a janela principal para o monitor de projeção. Teste o WebGL no computador da igreja antes do culto.

## Desenvolvimento
```bash
npm install
npm run build -- 2026-12-26-jaco
npm run preview
```

O motor fica em `engine/`, os dados específicos em `sermoes/<data-tema>/slides.js`. Cada arquivo de dados exporta `slides` e `meta`. O build compila o motor e o conteúdo em um arquivo HTML independente. Para um sermão novo, crie uma pasta de dados, ajuste as cenas, rode o build e acrescente o link ao catálogo.

## GitHub Pages
No repositório: Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save.

O motor usa Three.js 0.180.0 (licença MIT, incluída). Não há dependência externa em tempo de execução.
