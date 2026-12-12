# DESIGN.md — Salão ("Porcelana & Ameixa")

**Estilo:** editorial quente e acolhedor, como a papelaria de um studio de unhas: papel porcelana, ameixa profunda, rosé e filetes dourados. Fraunces (serifa) dá personalidade a títulos e números; Inter cuida da leitura.

**Dials:** variação de layout 5 · movimento 3 · densidade 5.

## Tokens (claro / escuro automático via prefers-color-scheme)
- `--bg` #FBF6F2 / #161019 · `--card` #FFF / #211826 · `--card2` #F5EDE7 / #2B2030 · `--line` #E8DCD3 / #3A2C3F
- `--txt` #2B1722 / #F6ECE9 · `--mut` #76626C / #B6A5AF (contraste ≥ 4,5:1)
- `--acc` rosé #B03468 / #EE8DB4 · `--gold` #A9772C / #D9AA5E · `--plum` #3A1630 / #4A1D3E (hero, FAB, seleção)
- Semânticas: `--ok`, `--warn`, `--bad` com fundos `--okbg/--warnbg/--badbg`
- Tipografia: `--serif` Fraunces (títulos, números grandes, horários) · Inter (resto). Rótulos de seção: 11,5px, caixa alta, espaçada, dourado.
- Raios: 14–18px. Sem sombras pesadas; hierarquia por cor e filete, não por brilho.

## Regras
- Um elemento dominante por tela: o cartão ameixa (resumo do dia / total do mês).
- Sem gradiente roxo; sem emoji em botões de ação.
- Movimento: `--ease` cubic-bezier(.2,.8,.2,1); microinterações 160–250 ms; troca de aba 320 ms com escalonamento curto; só `transform`/`opacity`; respeita `prefers-reduced-motion`.
- Alvos de toque ≥ 44px, foco visível.
