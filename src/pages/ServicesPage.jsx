// src/pages/ServicesPage.jsx

import React, { useState, useEffect, useRef } from 'react';

function extractYouTubeId(url) {
    const match = url.match(/(?:embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
}

function LazyEmbed({ url, title }) {
    const containerRef = useRef(null);
    const [shouldLoad, setShouldLoad] = useState(false);
    const [playYouTube, setPlayYouTube] = useState(false);

    const isYouTube = url.includes('youtube.com') || url.includes('youtu.be');
    const isInstagram = url.includes('instagram.com');
    const youtubeId = isYouTube ? extractYouTubeId(url) : null;

    useEffect(() => {
        if (isYouTube) return; // YouTube só carrega ao clicar

        const element = containerRef.current;
        if (!element) return;

        if (!('IntersectionObserver' in window)) {
            setShouldLoad(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setShouldLoad(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '250px 0px' }
        );

        observer.observe(element);
        return () => observer.disconnect();
    }, [isYouTube]);

    // --- YOUTUBE: Thumbnail leve + carregamento só no clique ---
    if (isYouTube && youtubeId) {
        return (
            <div className="preview-iframe preview-embed-box preview-embed-youtube">
                {playYouTube ? (
                    <iframe
                        className="preview-embed-frame"
                        src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
                        title={title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                ) : (
                    <button
                        type="button"
                        className="yt-lite-trigger"
                        onClick={() => setPlayYouTube(true)}
                        aria-label={`Reproduzir vídeo: ${title}`}
                    >
                        <img
                            src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
                            alt={title}
                            loading="lazy"
                            className="yt-lite-thumb"
                        />
                        <span className="yt-lite-play-btn" aria-hidden="true">▶</span>
                        <span className="yt-lite-title">{title}</span>
                    </button>
                )}
            </div>
        );
    }

    // --- INSTAGRAM: Monta só quando entra perto da tela ---
    const finalUrl = isInstagram
        ? `${url.split('/embed')[0]}/embed/`
        : url;

    return (
        <div
            ref={containerRef}
            className="preview-iframe preview-embed-box preview-embed-instagram"
        >
            {shouldLoad ? (
                <iframe
                    className="preview-embed-frame"
                    src={finalUrl}
                    title={title}
                    loading="lazy"
                    allow="encrypted-media; clipboard-write; picture-in-picture"
                    allowFullScreen
                />
            ) : (
                <div className="embed-placeholder">
                    <span>Carregando prévia...</span>
                </div>
            )}
        </div>
    );
}

function ServicesPage() {
    const [activeTab, setActiveTab] = useState('atletas'); // 'atletas' ou 'clubes'
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            window.scrollTo({ top: 0 });
            return;
        }

        const contentArea = document.getElementById('main-services-content');
        if (contentArea) {
            contentArea.scrollIntoView({ behavior: 'smooth' });
        }
    }, [activeTab]);

    const scrollToContent = () => {
        const contentArea = document.getElementById('main-services-content');
        if (contentArea) {
            contentArea.scrollIntoView({ behavior: 'smooth' });
        }
    };

    return (
        <div className="services-page">

            {/* --- 1. HERO SECTION --- */}
            <section className="services-hero-section">
                <div className="services-hero-overlay">
                    <h1 className="services-title">
                        Comunicação estratégica
                    </h1>
                    <p className="services-subtitle-text">
                        Na Acesso Imagens, reunimos comunicação, marketing, conteúdo, fotografia, design, relacionamento e estratégia para construir marcas e carreiras dentro do futebol.
                    </p>
                    <p className="services-description-text">
                        Cada cliente possui uma necessidade diferente. Por isso, nossa assessoria é construída de forma personalizada, reunindo as ferramentas e profissionais necessários para transformar <strong>posicionamento em presença</strong>, <strong>presença em relacionamento</strong> e <strong>relacionamento em oportunidades</strong>.
                    </p>

                    <button
                        type="button"
                        onClick={scrollToContent}
                        className="scroll-down-btn"
                        title="Descer para ver serviços"
                    >
                        ↓
                    </button>
                </div>
            </section>

            {/* --- 2. NAVEGAÇÃO DE ABAS (ATLETAS vs CLUBES) --- */}
            <div id="main-services-content" className="services-tabs-wrapper">
                <div className="services-tabs-container">
                    <button
                        type="button"
                        className={`services-tab ${activeTab === 'atletas' ? 'active' : ''}`}
                        onClick={() => setActiveTab('atletas')}
                    >
                        <span className="tab-icon"></span> PARA ATLETAS
                    </button>
                    <button
                        type="button"
                        className={`services-tab ${activeTab === 'clubes' ? 'active' : ''}`}
                        onClick={() => setActiveTab('clubes')}
                    >
                        <span className="tab-icon"></span> PARA CLUBES
                    </button>
                </div>
            </div>

            {/* Removida a classe duplicada "container" (o Layout.jsx já aplica .container) */}
            <div className="services-container">

                {/* ========================================================= */}
                {/*                       ABA: ATLETAS                        */}
                {/* ========================================================= */}
                {activeTab === 'atletas' && (
                    <div className="tab-content fade-in">

                        <div className="services-section-header">
                            <h2 className="section-main-title">Construção e Gestão de Imagem Profissional</h2>
                            <p className="section-main-desc">
                                A sua carreira dentro e fora das quatro linhas. Trabalhamos para transformar o atleta em uma <strong>marca profissional</strong>, cuidando da imagem, comunicação, conteúdo e relacionamento ao longo da carreira.
                            </p>
                        </div>

                        <div className="services-grid">

                            {/* 1. Fotografia Esportiva */}
                            <div className="service-card">
                                <h3>Fotografia Esportiva</h3>
                                <p className="service-desc">Construímos um banco de imagens profissional para valorizar a carreira e a identidade do atleta. Realizamos coberturas de jogos, Media Day e registros institucionais, além de conteúdos pensados para redes sociais e materiais profissionais.</p>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.instagram.com/p/DbzIu47jc4i/embed" title="Foto 1" />
                                    <LazyEmbed url="https://www.instagram.com/p/DYltK0bDS5v/embed" title="Foto 2" />
                                    <LazyEmbed url="https://www.instagram.com/p/DZiWiFjEVhi/embed" title="Foto 3" />
                                    <LazyEmbed url="https://www.instagram.com/p/DbuVaattMrR/embed" title="Foto 4" />
                                    <LazyEmbed url="https://www.instagram.com/p/Dbs2dqwlnPH/embed" title="Foto 5" />
                                    <LazyEmbed url="https://www.instagram.com/p/DbswL9bHN1q/embed" title="Foto 6" />
                                </div>
                            </div>

                            {/* 2. Produção de Conteúdo */}
                            <div className="service-card">
                                <h3>Produção de Conteúdo</h3>
                                <p className="service-desc">Contamos a história do atleta dentro e fora de campo. Produzimos vídeos, Reels, entrevistas, bastidores, conteúdos de rotina e materiais para redes sociais, criando uma comunicação mais próxima, autêntica e alinhada aos objetivos da carreira.</p>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.instagram.com/reel/C9f6isqxT2T/embed" title="Gabi" />
                                    <LazyEmbed url="https://www.instagram.com/p/DDfxB7lRqhE/embed" title="Luan" />
                                    <LazyEmbed url="https://www.instagram.com/p/DHTaxvhREfO/embed" title="Jonathan" />
                                    <LazyEmbed url="https://www.instagram.com/p/DW640dgCR4n/embed" title="Júlio" />
                                    <LazyEmbed url="https://www.instagram.com/p/DTYtbBNkcJU/embed" title="Vitinho" />
                                    <LazyEmbed url="https://www.youtube.com/embed/nnnqypolvEU" title="Bastidores Fast" />
                                </div>
                            </div>

                            {/* 3. Assessoria de Imprensa */}
                            <div className="service-card">
                                <h3>Assessoria de Imprensa</h3>
                                <p className="service-desc">Transformamos conquistas, momentos e histórias da carreira em oportunidades de visibilidade. Produzimos releases, pautas e conteúdos jornalísticos, além de trabalhar o relacionamento com jornalistas e veículos de comunicação.</p>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.instagram.com/p/DY5PcgmFWPw/embed" title="Organização na CBF" />
                                    <LazyEmbed url="https://www.instagram.com/reel/DPt6XjgEZm2/embed" title="Mídia Luan" />
                                    <LazyEmbed url="https://www.instagram.com/p/DbevmGZNFIG/embed" title="Mídia Júlio Cesar" />
                                    <LazyEmbed url="https://www.instagram.com/p/DbLmxzrRm9I/embed" title="Mídia Kelvin" />
                                    <LazyEmbed url="https://www.instagram.com/p/DccC8TTnR79/embed" title="Mídia EC Passo Fundo" />
                                    <LazyEmbed url="https://www.instagram.com/reel/DcHo5cYt85r/embed" title="Mídia Léo Salgado" />
                                </div>
                            </div>

                            {/* 4. Relacionamento & Mercado */}
                            <div className="service-card highlight-card">
                                <h3>Relacionamento & Mercado</h3>
                                <p className="service-desc">Criamos conexões que podem gerar novas oportunidades para a carreira. Trabalhamos a aproximação com marcas, patrocinadores, profissionais do futebol e comunidades, ampliando a presença do atleta no mercado esportivo.</p>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.instagram.com/p/DVyePZWDZx_/embed" title="SJ x Acesso Imagens" />
                                    <LazyEmbed url="https://www.instagram.com/reel/DWO69N5ji0q/embed" title="Léo Salgado" />
                                    <LazyEmbed url="https://www.instagram.com/p/DUWFcpNEf3o/embed" title="Jon x N1" />
                                    <LazyEmbed url="https://www.instagram.com/reel/DW4AWvZDeti/embed" title="Fatmap" />
                                </div>
                            </div>

                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/*                       ABA: CLUBES                         */}
                {/* ========================================================= */}
                {activeTab === 'clubes' && (
                    <div className="tab-content fade-in">

                        <div className="services-section-header">
                            <h2 className="section-main-title">Do campo à comunidade</h2>
                            <p className="section-main-desc">
                                Construímos a comunicação, a imagem e a presença do seu clube <strong>dentro e fora do estádio</strong>. Transformamos a sua marca numa potência de engajamento e negócios.
                            </p>
                        </div>

                        <h3 className="section-sub-title">Nossas Soluções para Clubes</h3>

                        <div className="services-grid">

                            {/* 1. Ativação de Marca */}
                            <div className="service-card">
                                <h3>Ativação de Marca</h3>
                                <p className="service-desc">Transformamos o clube em uma marca presente também fora das quatro linhas, criando experiências que aproximam torcedores, comunidade e parceiros. Desenvolvemos ações em escolas, experiências em dias de jogo e ativações com mascotes, fortalecendo o vínculo entre clube e público.</p>

                                <div className="case-box">
                                    <h4 className="case-title">🐻 Mascote Mateusz</h4>
                                    <p className="case-text">Criado em parceria com a Secretaria de Educação de São Mateus. Baseado no Urso, com forte influência da cultura polonesa enraizada no município, acompanhado de seu Erva-Mate, simbolizando união, comunicação e educação.</p>
                                </div>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.youtube.com/embed/ExmCINyAic0" title="Vídeo do Mateusz" />
                                    <LazyEmbed url="https://www.instagram.com/p/DPMEJBkjjBd/embed" title="Foto do Mateusz" />
                                </div>
                            </div>

                            {/* 2. Identidade & Media Day */}
                            <div className="service-card">
                                <h3>Identidade & Media Day</h3>
                                <p className="service-desc">Construímos a identidade visual e a comunicação do clube de forma profissional e padronizada. Planejamos e produzimos Media Days, materiais institucionais e conteúdos que valorizam atletas e comissão técnica.</p>

                                <div className="case-box">
                                    <h4 className="case-title">Presskit Passo Fundo</h4>
                                    <p className="case-text" style={{ marginBottom: '10px' }}>Uma construção completa da identidade do clube preparada exclusivamente para a imprensa.</p>

                                    <a
                                        href={encodeURI('/PRESSKIT  ECPF X SANTACRUZ-RS.pdf')}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="link-tag"
                                    >
                                        📄 Acessar Presskit Completo
                                    </a>
                                </div>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.instagram.com/reel/DcPkc5pyiax/embed" title="Material de Coletiva" />
                                    <LazyEmbed url="https://www.instagram.com/reel/DcKC2XIpjJC/embed" title="Boletim Semanal" />
                                </div>
                            </div>

                            {/* 3. Marketing Esportivo */}
                            <div className="service-card">
                                <h3>Marketing Esportivo</h3>
                                <p className="service-desc">Desenvolvemos estratégias comerciais que ajudam o clube a transformar sua audiência em oportunidades de negócio. Criamos campanhas de ingresso e sócio, produtos, ações comerciais e projetos que fortalecem o relacionamento e a rentabilidade do clube.</p>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.instagram.com/p/DbQfkgtFTKi/embed" title="Venda na Procissão" />
                                    <LazyEmbed url="https://www.instagram.com/p/DcOkg3fFV1P/embed" title="Serviços de Jogo" />
                                </div>
                            </div>

                            {/* 4. Gestão de Redes Sociais */}
                            <div className="service-card">
                                <h3>Gestão de Redes Sociais</h3>
                                <p className="service-desc">Gerimos as redes sociais do clube, desde o Instagram ao YouTube, com planejamento de postagens sobre o calendário do time na temporada atual, vídeos de atualizações do dia a dia no clube.</p>

                                <ul className="custom-list check-list">
                                    <li>Clube, Período e Métricas</li>
                                    <li>Relacionamento direto com a torcida</li>
                                </ul>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.instagram.com/p/DaiUbGbFV3E/embed" title="Calendário de Jogos" />
                                    <LazyEmbed url="https://www.instagram.com/p/DbohmSgiYGr/embed" title="Passo Pela Estrada" />
                                    <LazyEmbed url="https://www.instagram.com/p/DVHCeiRD3kg/embed" title="Contagem Prudentópolis" />
                                    <LazyEmbed url="https://www.instagram.com/p/DbZJ1cWCebz/embed" title="Contagem Passo Fundo" />
                                </div>
                            </div>

                            {/* 5. Patrocinadores */}
                            <div className="service-card">
                                <h3>Patrocinadores</h3>
                                <p className="service-desc">Criamos oportunidades para valorizar os patrocinadores e ampliar sua exposição junto à torcida. Desenvolvemos conteúdos exclusivos, ativações em campo, campanhas personalizadas e estratégias digitais que conectam marcas ao universo do futebol.</p>

                                <div className="preview-wrapper">
                                    <LazyEmbed url="https://www.youtube.com/embed/VVIO3X9asTU" title="Ativação Mateusz" />
                                    <LazyEmbed url="https://www.instagram.com/p/DVHCeiRD3kg/embed" title="Contagem com Marcas" />
                                    <LazyEmbed url="https://www.instagram.com/reel/Dbbt0r7JMA6/embed" title="Parceiros no Rodapé" />
                                    <LazyEmbed url="https://www.instagram.com/p/DcZDmCoFXHb/embed" title="Destaque Patrocinador" />
                                </div>
                            </div>

                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/*             SECÇÃO COMUM (A ESTRUTURA / EQUIPA)           */}
                {/* ========================================================= */}
                <div className="team-section">
                    <h2 className="team-title">Quem está por trás da sua imagem?</h2>
                    <p className="team-desc">
                        Você não está a contratar "uma pessoa". Está a contratar <strong>uma estrutura inteira</strong> a pensar no seu projeto.
                    </p>

                    <div className="team-grid">
                        <div className="team-role"><strong>Fotógrafo:</strong> Banco de imagens.</div>
                        <div className="team-role"><strong>Designer:</strong> Identidade visual.</div>
                        <div className="team-role"><strong>Social Media:</strong> Estratégia de redes.</div>
                        <div className="team-role"><strong>Assessor:</strong> Imprensa e Relações.</div>
                        <div className="team-role"><strong>Videomaker:</strong> Audiovisual.</div>
                        <div className="team-role team-role-highlight"><strong>Estrategista:</strong> Coordenação.</div>
                    </div>
                </div>

                {/* ========================================================= */}
                {/*               RODAPÉ (CONCLUSÃO FORTE E CTA)              */}
                {/* ========================================================= */}
                <div className="cta-section">
                    <h3 className="cta-title">Não fazemos tudo igual para todos.</h3>
                    <p className="cta-desc">
                        Cada projeto possui uma realidade diferente. Partimos de um diagnóstico rigoroso para reunir as ferramentas exatas para construir a sua imagem.
                    </p>

                    <div className="cta-list-container">
                        <ul className="custom-list check-list">
                            <li>A ferramenta é fotografia.<br /><strong className="cta-strong">O produto é imagem.</strong></li>
                            <li>A ferramenta é Instagram.<br /><strong className="cta-strong">O produto é posicionamento.</strong></li>
                            <li>A ferramenta é mascote.<br /><strong className="cta-strong">O produto é relacionamento.</strong></li>
                        </ul>
                        <ul className="custom-list check-list">
                            <li>A ferramenta é assessoria.<br /><strong className="cta-strong">O produto é reputação.</strong></li>
                            <li>A ferramenta é conteúdo.<br /><strong className="cta-strong">O produto é presença.</strong></li>
                        </ul>
                    </div>

                    <a
                        href="https://wa.me/5592984840065?text=Olá!%20Gostaria%20de%20saber%20como%20a%20Acesso%20Imagens%20pode%20ajudar%20o%20meu%20projeto."
                        target="_blank"
                        rel="noopener noreferrer"
                        className="whatsapp-service-btn"
                    >
                        Falar com a nossa equipe
                    </a>
                </div>

            </div>
        </div>
    );
}

export default ServicesPage;
