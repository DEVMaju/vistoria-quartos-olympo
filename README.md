# Olympo | Sistema Integrado de Checagem de Status de Construção & Programação

## Publicar
1. Crie um repositório no GitHub e envie o **conteúdo** desta pasta (o `index.html` fica na raiz).
2. No Vercel: **Add New > Project**, importe o repositório, Framework Preset **Other**, e faça o Deploy.

## Ligar o salvamento compartilhado (faça antes de usar em equipe)
Sem isto o site abre em "Modo local" e cada pessoa vê apenas os próprios checks.

1. No projeto do Vercel: **Storage** (ou Marketplace) > **Upstash for Redis** > crie o banco e conecte ao projeto.
2. **Settings > Environment Variables**: crie `SENHA_EQUIPE` com a senha que a equipe vai usar.
3. **Deployments > Redeploy**.

Com o banco ligado, o botão **Entrar** aparece no topo. Sem ele, os checks ficam só no navegador de cada um. Qualquer um com o link pode ver o painel; só quem clica em **Entrar** com o login da equipe altera.
Usuário padrão: `ceosolympo` (para trocar, crie `USUARIO_EQUIPE`). Senha: a de `SENHA_EQUIPE`.
As mudanças aparecem para os outros em cerca de 5 a 10 segundos.
Marcações feitas no modo local não passam para o banco.

## Personalizar
- Etapas dos checks: início do `app.js`.
- Lista de quartos: `rooms.js`, no formato `[ordem, setor, nome]` (para o dia a dia, use **Adicionar quarto** e **Remover quarto** no site).

## Imagens dos quartos
Anexe o arquivo na ficha do quarto (o site reduz o tamanho antes de salvar) ou cole o link direto da imagem. Com o banco ligado, a imagem anexada aparece para toda a equipe.
