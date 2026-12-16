# Rotina Ofensiva

Metas, hábitos, tarefas e resumos diários/semanais para desenvolvimento pessoal — com uma gamificação simples: XP, níveis, ofensiva (sequência de dias), medalhas e uma loja de recompensas definidas por você.

Funciona no celular e no computador, pode ser instalado como app (PWA) e funciona offline.

## Funcionalidades

- **Metas flexíveis**, medidas do jeito que fizer sentido:
  - **Sim ou não** (fez ou não fez)
  - **Quantidade** (copos, páginas, km, exercícios…) com unidade e passo livres
  - **Tempo** (minutos/horas), com cronômetro ou registro rápido
  - **Checklist** (ex.: treino com 4 exercícios; conclui com X de N itens)
- **Frequência diária** (escolhendo os dias da semana) ou **semanal** (ex.: academia 4× por semana, estudar 10 h por semana).
- **Dificuldade** (leve, média, intensa) define o XP; progresso parcial também rende XP.
- **Editar uma meta não reescreve o passado**: o histórico é avaliado com a regra que valia em cada dia.
- **Dia de folga** e **pular um dia** de uma meta, sem quebrar a ofensiva.
- **Tarefas** avulsas com prazo, prioridade e área da vida.
- **Diário**: humor do dia e anotações.
- **Resumos** do dia, da semana (comparando com o mesmo período da semana anterior) e geral, com gráficos, mapa de calor e insights. Todo gráfico tem uma visão em tabela.
- **Áreas da vida** (saúde, mente, carreira…) para ver o equilíbrio entre elas.
- **Backup**: exportar/importar seus dados em JSON; dados de exemplo para explorar.
- Tema claro/escuro, sons e vibração opcionais, acessível por teclado e leitor de tela.

## Gamificação

| Elemento | Como funciona |
|---|---|
| **XP e níveis** | Cada meta rende XP pela dificuldade; parcial rende até metade; superar o alvo em 50% dá bônus; dia perfeito dá +25 XP. |
| **Ofensiva** | Dias seguidos cumprindo a regra escolhida em Ajustes (qualquer progresso, metade das metas ou todas). Dias sem metas e folgas não quebram. |
| **Escudos** | A cada 7 dias de ofensiva você ganha um escudo (máx. 3), que salva automaticamente um dia perdido. Também dá para comprar na loja. |
| **Moedas e loja** | Cada XP vira uma moeda; medalhas dão bônus. Troque por recompensas que você mesmo cadastra (um episódio de série, uma sobremesa…). |
| **Medalhas** | 24 conquistas (bronze, prata e ouro) por constância, volume, tempo investido, tarefas e mais. |

## Tecnologias

React 19 + TypeScript, Vite, Tailwind CSS v4, React Router, Zustand (estado salvo no navegador), Radix UI (componentes acessíveis), Lucide (ícones) e vite-plugin-pwa. Gráficos feitos à mão em SVG, sem biblioteca de gráficos.

## Rodando localmente

Requer Node.js 22.12 ou mais recente.

```bash
npm install
npm run dev        # servidor de desenvolvimento em http://localhost:5173
npm test           # testes das regras (XP, ofensiva, resumos, backup)
npm run build      # checagem de tipos + build de produção em dist/
npm run preview    # serve o build de produção localmente
```

## Publicando na Vercel

O projeto já vem com `vercel.json` (build do Vite, rotas da SPA e cache dos arquivos).

**Pelo GitHub (recomendado):**

1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório.
3. Se o projeto estiver numa subpasta do repositório, informe essa pasta em **Root Directory**.
4. Clique em **Deploy**. A cada `git push`, a Vercel publica de novo.

**Pela linha de comando:**

```bash
npx vercel          # primeira vez: faz login e cria o projeto (prévia)
npx vercel --prod   # publica em produção
```

## Seus dados

Tudo fica salvo no `localStorage` do navegador — sem conta e sem servidor. Isso significa que cada navegador/aparelho tem os próprios dados. Para levar seus dados a outro aparelho, use **Ajustes → Exportar backup** e depois **Importar backup** no outro aparelho. Sincronização automática entre aparelhos exigiria um backend (por exemplo, Supabase) — a camada de dados está isolada em `src/store/appStore.ts` para facilitar essa evolução.

## Estrutura

```
src/
  domain/      regras puras: tipos, XP, ofensiva, metas, resumos, medalhas, backup (com testes)
  store/       estado (Zustand) e efeitos visuais
  components/  interface: metas, tarefas, gráficos, layout, componentes base
  pages/       Hoje, Metas, Tarefas, Resumos, Conquistas, Ajustes
  hooks/       registro de progresso com feedback, cronômetro, tema
  lib/         datas, formatação pt-BR, sons e utilitários
```
