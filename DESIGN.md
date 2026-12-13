# DESIGN.md — Salão

**Estilo:** simples e nativo, como um app de iPhone: fonte do sistema (San Francisco no iPhone), formas retas, uma única cor de destaque (rosé #C2255C), sem gradientes, brilhos, serifas ou filetes decorativos.

**Dials:** variação de layout 2 · movimento 2 · densidade 5.

## Tokens (claro / escuro automático)
- `--bg` #F5F3F2 / #0F0D0E · `--card` #FFF / #1C191A · `--line` #E6E1DF / #322D2F
- `--txt` #1D1B1C / #F3EFEF · `--mut` #6B6567 / #A9A1A4 · `--acc` #C2255C / #F06C9B
- Semânticas: `--ok`, `--warn`, `--bad` e fundos `--okbg/--warnbg/--badbg`
- Raios: 10–12px. Seções: título pequeno cinza em caixa normal.

## Regras
- Um destaque por tela: cartão de resumo na cor de destaque.
- Sem emoji em botões de ação; sem decoração que não informe.
- Movimento: só fade de 180 ms ao trocar de aba e subida do painel; respeita `prefers-reduced-motion`.
- Alvos ≥ 44px, foco visível, contraste ≥ 4,5:1.
