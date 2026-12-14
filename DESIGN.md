# DESIGN.md — Ana Bianzeno · Nail Design (app "Salão")

**Marca:** monograma AB e letreiro finos, em preto e branco (`marca/`). O app herda isso: preto, branco e cinzas quentes, sem cor de destaque. Cor só para estado (ok / atenção / erro) e para a cor de cada serviço na agenda.

**Estilo:** simples e nativo (fonte do sistema), títulos em peso leve (300) para ecoar o traço fino da logo, formas retas, sem gradientes, serifas ou dourado.

**Dials:** variação de layout 2 · movimento 2 · densidade 5.

## Tokens (claro / escuro automático)
- `--bg` #F4F2EF / #000 · `--card` #FFF / #121212 · `--card2` #ECE9E5 / #1D1D1D · `--line` #E2DED9 / #2A2A2A
- `--txt` #111 / #F5F3F0 · `--mut` #6A6662 / #9C9893 · `--acc` = tinta (#111 / #FFF), `--on-acc` o inverso
- Semânticas: `--ok`, `--warn`, `--bad` e fundos `--okbg/--warnbg/--badbg`
- `--inv` (1 no claro, 0 no escuro) inverte a logo branca para preta no tema claro.
- Raios: 10–12px.

## Abertura e bloqueio
- `#gate`: tela preta com a logo a cada abertura (~1,5 s). Com bloqueio ligado, mostra Face ID / digital (WebAuthn de plataforma) e teclado de PIN de 4 números (PIN é obrigatório, como reserva).
- Preferência em `localStorage` (`meustudio.lock`, fora do backup): `{pin:{s,h}, cred, after}`. Volta a pedir ao voltar do segundo plano após `after` segundos (0 / 60 / 300).
- A demo usa chave própria e não mostra a logo da Ana.

## Regras
- Um destaque por tela: cartão de resumo em tinta.
- Sem emoji em botões de ação; sem decoração que não informe.
- Movimento: fade de 180 ms ao trocar de aba, subida do painel, entrada suave da logo; respeita `prefers-reduced-motion`.
- Alvos ≥ 44px, foco visível, contraste ≥ 4,5:1.
