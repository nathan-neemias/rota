# Rota

Mapa da frota ao vivo: cinco veículos rodando as rotas do dia, pedido novo encaixado no melhor ponto e reotimização de todas as rotas com um clique.

Projeto autoral de [Nathan Neemias](https://github.com/nathan-neemias) para mostrar como penso produto. **Todos os dados e o mapa são fictícios.**

Veja rodando, como vídeo e em tela cheia, em [nathanneemias.netlify.app](https://nathanneemias.netlify.app/#sistemas).

![Rota depois de otimizar](docs/tela.png)

## O que funciona

- **Veículos andando pelas ruas** a 60 quadros por segundo. As posições são escritas direto no SVG a cada frame, sem re-renderizar o React.
- **Pedido novo** (`src/rota/data.ts`, função `inserir`): o pedido entra no veículo e na posição que custam menos, considerando quilômetros, espera e atraso nas janelas de entrega.
- **Otimizar rotas** (função `otimizar`): ordena as paradas pendentes pela janela e aplica 2-opt até não melhorar mais, sem mexer no que já foi entregue. O mapa mostra a rota antiga tracejada e o ganho em quilômetros e horas.
- **Custo de rota** (função `custo`): a van sai às 07:30, anda a 18 km/h e fica 8 minutos em cada parada. Esperar a janela abrir custa pouco; chegar depois que ela fecha custa muito.
- **Entregas e motoristas**: lista com risco de atraso, carga de cada veículo e hora prevista de volta.
- **Modo tour** com cursor e legendas (`?tour` na URL).

## Rodar

```bash
npm install
npm run dev
```

## Stack

React 19, TypeScript, SVG e CSS puro. Mapa desenhado em grade, sem serviço de mapas.
