# 📋 Contexto do Projeto Frontend - Acesso Imagens

## 1. Visão Geral e Stack Tecnológica
- **Framework Core:** React 19 (JS/ES6 Module) construído com Vite.
- **Roteamento:** React Router Dom (v7).
- **Consumo de API:** Axios (comunicação com backend Django).
- **Gerenciamento de Autenticação:** JWT (`jwt-decode`), Login Social via Google (`@react-oauth/google`) e Facebook (`@greatsumini/react-facebook-login`).
- **Pagamentos:** SDK Oficial do Mercado Pago React (`@mercadopago/sdk-react`).
- **UI e Utilitários:** 
  - Ícones: `react-icons`.
  - Alertas/Notificações: `react-toastify`.
  - Dashboards e Gráficos: `chart.js` e `react-chartjs-2`.
  - Ferramentas de imagem: `html-to-image`.
- **Linting:** ESLint configurado para React.

## 2. Estrutura de Pastas Principal (React)
- `src/components/` -> [Componentes reutilizáveis como Botões, Modais, Navbar]
- `src/pages/` -> [Páginas inteiras como Home, Login, Dashboard, Carrinho]
- `src/services/` -> [Configurações do Axios e requisições para a API]
- `src/context/` -> [Gerenciadores de estado globais]

## 3. Padrões de Comunicação com a API (Backend)
- O Frontend consome a API do Django REST Framework (DRF) rodando no servidor.
- As requisições que exigem autenticação enviam o token JWT no cabeçalho (Header `Authorization: Bearer <token>`).
- Rotas principais mapeadas no React Router espelham as funcionalidades da Loja, Galeria, Dashboard de Fotógrafos e Área do Cliente.

## 4. Scripts Disponíveis
- Rodar em desenvolvimento: `npm run dev`
- Gerar build para produção: `npm run build`

## 5. Regras de Negócio, Upload, Downloads e Filtros
- **Upload Inteligente (Direct-to-S3):** O envio de fotos e vídeos é feito via Direct-to-S3 para o Cloudflare R2, utilizando URLs pré-assinadas (`presigned_url`).
- **Filtro Anti-Duplicata e Celery:** O React salva um registro temporário no `localStorage` (`album_{id}_fotos_enviadas`) com validade de 10 minutos.
- **Tratamento de Erros de Upload:** Se um arquivo falha, o React preserva o arquivo na lista local e exibe um botão de "Reenviar arquivos com erro".
- **Download Dinâmico de Vendas (Admin e Fotógrafo):** As páginas financeiras identificam se o item vendido é foto ou vídeo através da prop `venda.tipo` e solicitam o download original via `/dashboard/midia/:id/download/?tipo=...`.
- **Exibição Dinâmica no Modal:** O modal de vendas avalia `venda.tipo`. Se for vídeo, carrega o player `<video controls controlsList="nodownload">`. Se for foto, renderiza a tag `<img>` utilizando URLs assinadas de miniatura.
- **Pesquisa Inteligente (Admin):** O filtro de vendas no painel administrativo permite pesquisar pelo "Nome ou E-mail do Cliente", injetando o parâmetro `cliente_nome` na requisição GET, e os resultados são renderizados automaticamente (as 20 vendas mais recentes) caso não haja filtros ativos.