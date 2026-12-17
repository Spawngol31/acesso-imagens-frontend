# 📋 Contexto do Projeto Frontend - Acesso Imagens

## 1. Visão Geral e Stack Tecnológica
- **Framework Core:** React 19 (JS/ES6 Module) construído com Vite.
- **Roteamento:** React Router Dom (v7).
- **Consumo de API:** Axios (`src/api/axiosInstance.js` para chamadas autenticadas ao Django e `axios` puro para upload direto ao R2 sem cabeçalhos de autenticação do backend).
- **Gerenciamento de Autenticação:** JWT (`jwt-decode`), Login Social via Google (`@react-oauth/google`) e Facebook (`@greatsumini/react-facebook-login`).
- **Pagamentos:** SDK Oficial do Mercado Pago React (`@mercadopago/sdk-react`).
- **UI e Utilitários:** 
  * Ícones: `react-icons`.
  * Alertas/Notificações: `react-toastify`.
  * Dashboards e Gráficos: `chart.js` e `react-chartjs-2`.
  * Ferramentas de imagem: `html-to-image`.
- **Linting:** ESLint configurado para React.

## 2. Estrutura de Pastas Principal (React)
- `src/api/` -> Instância configurada do Axios (`axiosInstance.js`) com interceptors JWT.
- `src/components/` -> Componentes reutilizáveis (`Layout.jsx`, modais, navegação mobile/desktop).
- `src/pages/` -> Páginas públicas (`Home`, `Login`, `NewsDetailPage`, `ServicesPage`, `Carrinho`) e áreas privadas (`pages/dashboard/` para fotógrafos e `pages/admin/` para administradores).
- `src/context/` -> Gerenciadores de estado globais (autenticação, carrinho).

## 3. Padrões de Comunicação com a API (Backend)
- O Frontend consome a API do Django REST Framework (DRF) via `axiosInstance`.
- Requisições autenticadas enviam o token JWT no header `Authorization: Bearer <token>`.
- Uploads diretos para o Cloudflare R2 usam `axios.put(presigned_url, file)` sem o `axiosInstance` para evitar conflitos de CORS/assinatura S3v4.
- Na navegação mobile (`Layout.jsx`), o botão de carrinho só é exibido para visitantes ou usuários com `papel === 'CLIENTE'`.

## 4. Scripts Disponíveis
- Rodar em desenvolvimento: `npm run dev`
- Gerar build para produção: `npm run build`

## 5. Regras de Negócio e Upload (`DashboardAlbumDetailPage.jsx`)
- **Upload Direct-to-S3 em Lotes:** Fotos são enviadas em lotes concorrentes (5 por vez) e vídeos em lotes de 2, seguindo o fluxo: `POST /dashboard/get-presigned-url/` -> `PUT presigned_url` (R2) -> `POST /fotos/upload/` ou `/dashboard/videos/upload/`.
- **Filtro Anti-Duplicata e Sincronia com Celery:**
  * Para evitar envios duplicados enquanto o Celery ainda processa as miniaturas, o React registra os arquivos enviados com sucesso no `localStorage` (`album_{id}_fotos_enviadas` e `album_{id}_videos_enviados`) com **validade de 10 minutos** (`TEMPO_FILA_CELERY_MS`).
  * Passados os 10 minutos (ou em outro dispositivo), a fonte da verdade passa a ser a lista retornada pela API (`album.fotos` e `album.videos`), comparando o nome do arquivo normalizado (sem acentos, espaços trocados por `_`, sem símbolos especiais, em minúsculas — espelhando exatamente a regra do backend).
  * Qualquer exclusão (individual, seleção múltipla ou exclusão de pasta/categoria) limpa o `localStorage` do álbum para liberar o reenvio das mídias excluídas.
- **Tratamento Nominal de Falhas e Reenvio:** Se algum arquivo falhar no upload, o modal permanece aberto listando os nomes exatos dos arquivos com erro (`failedFiles` / `failedVideos`) e disponibilizando o botão *"Reenviar X com erro"*. Nos vídeos, os títulos e preços digitados em `stagedVideos` são preservados.
- **URLs de Compartilhamento:** A cópia de link do álbum usa a rota pública do próprio React (`window.location.origin + /album/:id`).

## 6. Módulo Financeiro e Saques (Fotos + Vídeos)
- **Painel do Fotógrafo (`DashboardVendasPage.jsx`):**
  * Exibe saldo pendente unificado (fotos + vídeos), ranking dos 5 álbuns mais vendidos (`MÍDIAS VENDIDAS`), histórico de recibos e lista de vendas confirmadas com diferenciação visual para vídeos (`🎥`).
  * Modal de detalhes renderiza `<img>` para fotos e `<video controls controlsList="nodownload">` para vídeos, usando o download unificado `/dashboard/midia/:id/download/?tipo=foto|video`.
  * Botão **Limpar** filtros passa o objeto vazio diretamente para `buscarVendas(filtrosCustom)` para evitar leitura de estado defasado.
- **Solicitação de Saques (`FotografoSaquesPage.jsx`):**
  * Busca o saldo pendente real de `/dashboard/minhas-vendas-json/` e solicita o saque integral via `POST /dashboard/saques/`.
  * Bloqueia o botão de solicitação (`temSaquePendente` -> *"Saque em análise"*) enquanto já existir um saque com status `PENDENTE`.
- **Painel Admin (`AdminFinanceiroPage.jsx` e `AdminSaquesPage.jsx`):**
  * `AdminFinanceiroPage.jsx`: Lista vendas de fotos e vídeos, exporta planilha CSV, exibe detalhes/preview da mídia e permite o zeramento manual de saldo (`POST /admin/registrar-pagamento-fotografo/`).
  * `AdminSaquesPage.jsx`: Lista solicitações pendentes com valor dinâmico atualizado (fotos + vídeos), botão de copiar chave PIX e aprovação/recusa com envio opcional de comprovante.

## 7. Layout Público, Navegação Mobile e Embeds (`Layout.jsx` e `ServicesPage.jsx`)
- **Fechamento do Menu Mobile (`Layout.jsx`):** O listener `handleClickOutside` (`mousedown` e `touchstart`) valida simultaneamente `mobileMenuRef` (`.bottom-nav-bar`) e `publicNavRef` (`.public-nav`) antes de fechar o menu, evitando que o `touchstart` feche o menu antes do `click` nos `<NavLink>` no celular. O fechamento ao escolher um item também é reforçado via `onClick` na `.public-nav`.
- **Container Único:** O `Layout.jsx` já envolve `<Outlet />` em `<div className="container">`; páginas internas como `ServicesPage.jsx` não devem duplicar a classe `.container` para não reduzir a largura útil no mobile.
- **Embeds Sob Demanda (`ServicesPage.jsx` - `LazyEmbed`):**
  * **Instagram:** Montado apenas ao se aproximar da viewport via `IntersectionObserver` (`rootMargin: '250px 0px'`) + `loading="lazy"`. No mobile (`<= 768px`), o `.preview-wrapper` usa carrossel horizontal (`scroll-snap-type: x mandatory`) preservando a largura mínima de `326px` exigida pelo embed oficial do Instagram.
  * **YouTube:** Renderiza thumbnail leve (`hqdefault.jpg`) com botão de play e só monta o `<iframe>` (`youtube-nocookie.com`) ao clicar, evitando erros de bloqueadores de anúncio e peso inicial.
