// src/pages/dashboard/DashboardAlbumDetailPage.jsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import axios from 'axios'; // 🚀 IMPORTANTE: Axios puro para S3 sem cabeçalhos do Django
import { toast } from 'react-toastify';

// --- Componente de Formulário para Edição Individual ---
function MediaEditForm({ media, mediaType, onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        legenda: media.legenda || media.titulo || '',
        preco: media.preco || '0.00',
        rotacao: media.rotacao || 0,
    });

    useEffect(() => {
        setFormData({
            legenda: media.legenda || media.titulo || '',
            preco: media.preco || '0.00',
            rotacao: media.rotacao || 0,
        });
    }, [media]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRotate = () => {
        setFormData(prevFormData => ({
            ...prevFormData,
            rotacao: (prevFormData.rotacao + 90) % 360
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(media.id, formData);
    };

    return (
        <div className="inline-edit-form">
            <h3 className="media-edit-title">Editar {mediaType === 'foto' ? 'Foto' : 'Vídeo'}</h3>
            <form onSubmit={handleSubmit}>
                {mediaType === 'foto' && media.imagem_url && (
                    <div className="rotation-preview-wrapper">
                        <img 
                            src={media.imagem_url} 
                            alt="Pré-visualização" 
                            style={{ transform: `rotate(${formData.rotacao}deg)` }}
                            className="media-edit-preview-img"
                        />
                    </div>
                )}
                <div className="media-edit-input-group">
                    <label className="media-edit-label">{mediaType === 'foto' ? 'Legenda' : 'Título'}</label>
                    <input name="legenda" value={formData.legenda} onChange={handleChange} className="media-edit-input" />
                </div>
                <div className="media-edit-input-group">
                    <label className="media-edit-label">Preço (R$)</label>
                    <input name="preco" type="number" step="0.01" value={formData.preco} onChange={handleChange} required className="media-edit-input" />
                </div>
                {mediaType === 'foto' && (
                    <div className="rotation-control-box">
                        <label className="rotation-label">Rotação: {formData.rotacao}°</label>
                        <button type="button" onClick={handleRotate} className="rotation-btn">Girar ↺</button>
                    </div>
                )}
                <div className="media-edit-actions">
                    <button type="button" onClick={onCancel} className="media-edit-btn-cancel">Cancelar</button>
                    <button type="submit" className="media-edit-btn-save">Salvar</button>
                </div>
            </form>
        </div>
    );
}

// --- COMPONENTE DO CARD DE VÍDEO DO PAINEL ---
function DashboardVideoPreviewCard({ video, setActionModalMedia, setActionModalType, isSelectionMode, isSelected, onToggleSelect }) {
    const videoRef = useRef(null);
    const [isHovered, setIsHovered] = useState(false);

    const handleMouseEnter = () => {
        setIsHovered(true);
        if (videoRef.current) {
            videoRef.current.play().catch(error => console.log("Erro ao reproduzir:", error));
        }
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0; 
        }
    };

    return (
        <div 
            className={`dashboard-media-card ${isSelected ? 'selected' : ''}`}
            onMouseEnter={handleMouseEnter} 
            onMouseLeave={handleMouseLeave}
            onClick={() => isSelectionMode && onToggleSelect(video.id)}
            style={{ cursor: isSelectionMode ? 'pointer' : 'default' }}
        >
            {isSelectionMode && (
                <div className="media-checkbox-overlay">
                    <input type="checkbox" checked={isSelected} readOnly className="custom-checkbox" />
                </div>
            )}

            <div className="dashboard-media-image video-preview-box">
                
                {video.arquivo_preview_url ? (
                    <>
                        <video 
                            ref={videoRef}
                            src={video.arquivo_preview_url}
                            poster={video.miniatura_url}
                            muted 
                            loop 
                            playsInline
                            className="video-player-cover"
                        />
                        {!isHovered && (
                            <div className="video-play-icon-overlay">
                                <span className="play-icon-triangle">▶</span>
                            </div>
                        )}
                    </>
                ) : video.miniatura_url ? (
                    <img src={video.miniatura_url} alt={video.titulo} className="video-player-cover" />
                ) : (
                    <div className="video-processing-box">
                        <span className="processing-icon">⏳</span>
                        <span className="processing-text">Processando...</span>
                    </div>
                )}
            </div>

            <div className="dashboard-media-info">
                <p className="media-title">{video.titulo}</p>
                <p className="media-price-text">R$ {parseFloat(video.preco).toFixed(2)}</p>
                <div className="media-actions-row">
                    <button 
                        onClick={(e) => { e.stopPropagation(); setActionModalMedia(video); setActionModalType('video'); }} 
                        disabled={isSelectionMode}
                        className={`button-outline media-options-btn ${isSelectionMode ? 'disabled-opacity' : ''}`}
                    >
                        Opções
                    </button>
                </div>
            </div>
        </div>
    );
}

// --- COMPONENTE DE PAGINAÇÃO NUMÉRICA ---
const CustomPagination = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;

    const getPaginationRange = () => {
        const delta = 1;
        const range = [];
        for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
            range.push(i);
        }
        if (currentPage - delta > 2) range.unshift("...");
        if (currentPage + delta < totalPages - 1) range.push("...");

        range.unshift(1);
        if (totalPages > 1) range.push(totalPages);
        return range;
    };

    const pages = getPaginationRange();

    return (
        <div className="pagination-container">
            <button 
                onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1}
                className="pagination-nav-btn"
                style={{ cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.4 : 1 }}
            >
                &lt;
            </button>

            {pages.map((page, index) => (
                <React.Fragment key={index}>
                    {page === "..." ? (
                        <span className="pagination-ellipsis">...</span>
                    ) : (
                        <button
                            onClick={() => onPageChange(page)}
                            className={`pagination-number ${currentPage === page ? 'active' : ''}`}
                        >
                            {page}
                        </button>
                    )}
                </React.Fragment>
            ))}

            <button 
                onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages}
                className="pagination-nav-btn"
                style={{ cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.4 : 1 }}
            >
                &gt;
            </button>
        </div>
    );
};

// --- Componente Principal da Página ---
function DashboardAlbumDetailPage() {
    const [album, setAlbum] = useState(null);
    const [loading, setLoading] = useState(true);
    const { id } = useParams(); // album ID
    
    const [activeGlobalModal, setActiveGlobalModal] = useState(null); 

    // Estados para Upload de Fotos
    const [fotoFiles, setFotoFiles] = useState([]);
    const [meusJornais, setMeusJornais] = useState([]); 
    const [selectedJornais, setSelectedJornais] = useState([]);
    
    const [uploadDestino, setUploadDestino] = useState('site'); 
    const [fotoPreco, setFotoPreco] = useState('15.00');
    const [fotoLegenda, setFotoLegenda] = useState('');
    const [fotoCategoria, setFotoCategoria] = useState(''); 

    const [isUploadingFotos, setIsUploadingFotos] = useState(false);
    const [uploadStatusMsg, setUploadStatusMsg] = useState('');
    const [failedFiles, setFailedFiles] = useState([]);

    // Estados para Upload de Vídeos
    const [stagedVideos, setStagedVideos] = useState([]);
    const [isUploadingVideos, setIsUploadingVideos] = useState(false);
    const [uploadProgressVideos, setUploadProgressVideos] = useState(0);
    const [videoCategoria, setVideoCategoria] = useState(''); 
    const [failedVideos, setFailedVideos] = useState([]);
    
    // Outros estados
    const [isPolling, setIsPolling] = useState(false);
    const [editingMedia, setEditingMedia] = useState(null);
    const [mediaType, setMediaType] = useState('');
    const [newPhotoPrice, setNewPhotoPrice] = useState('');
    const [newVideoPrice, setNewVideoPrice] = useState('');

    const [actionModalMedia, setActionModalMedia] = useState(null);
    const [actionModalType, setActionModalType] = useState(''); 

    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [fotoParaMudar, setFotoParaMudar] = useState(null);

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [mediaToDelete, setMediaToDelete] = useState(null);

    const [selectedTab, setSelectedTab] = useState('Todas');

    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedFotos, setSelectedFotos] = useState([]);
    const [selectedVideos, setSelectedVideos] = useState([]);

    const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
    const [isCategoryDeleteModalOpen, setIsCategoryDeleteModalOpen] = useState(false);
    const [categoryToDelete, setCategoryToDelete] = useState(null);

    const [isMobileActionsMenuOpen, setIsMobileActionsMenuOpen] = useState(false);

    // Função para copiar o link público do álbum
    const handleCopyAlbumLink = () => {
        setIsMobileActionsMenuOpen(false); // Fecha o menu mobile se estiver aberto
        let apiUrl = import.meta.env.VITE_API_URL || window.location.origin;
        if (apiUrl.endsWith('/')) {
            apiUrl = apiUrl.slice(0, -1);
        }
        
        // Se a sua URL pública for diferente da API, ajuste aqui.
        // Geralmente a URL pública no React é origin + rota, ex: https://meusite.com/album/123
        const publicUrl = `${window.location.origin}/album/${id}`;
        
        navigator.clipboard.writeText(publicUrl)
            .then(() => toast.success("Link do álbum copiado para a área de transferência!"))
            .catch(err => {
                console.error("Erro ao copiar o link: ", err);
                toast.error("Erro ao copiar o link. Tente novamente.");
            });
    };

    const itensPorPagina = 20;

    const fetchAlbumDetails = useCallback(async () => {
        try {
            const response = await axiosInstance.get(`/albuns/${id}/?timestamp=${new Date().getTime()}`);
            setAlbum(response.data);
        } catch (error) {
            toast.error("Erro ao carregar os detalhes do álbum.");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => { fetchAlbumDetails(); }, [fetchAlbumDetails]);

    useEffect(() => {
        const fetchJornais = async () => {
            try {
                const resJornais = await axiosInstance.get('/admin/jornais-parceiros/meus_jornais/');
                setMeusJornais(resJornais.data);
            } catch (error) {
                console.error("Erro ao buscar jornais:", error);
            }
        };
        fetchJornais();
    }, []);

    const toggleJornal = (jornalId) => {
        if (selectedJornais.includes(jornalId)) {
            setSelectedJornais(prev => prev.filter(j_id => j_id !== jornalId));
        } else {
            setSelectedJornais(prev => [...prev, jornalId]);
        }
    };

    const pollingIntervalRef = useRef(null);

    const startPolling = useCallback(() => {
        if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
        setIsPolling(true);
        let pollCount = 0;
        
        pollingIntervalRef.current = setInterval(() => {
            fetchAlbumDetails();
            pollCount++;
            if (pollCount >= 24) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
                setIsPolling(false);
            }
        }, 5000);
    }, [fetchAlbumDetails]);

    useEffect(() => { return () => { if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current); }; }, []);

    const todasCategorias = new Set();
    const rawPhotoList = album?.fotos || [];
    const rawVideoList = album?.videos || [];

    rawPhotoList.forEach(f => {
        if (f.categoria && f.categoria.trim() !== '') todasCategorias.add(f.categoria.trim());
    });
    rawVideoList.forEach(v => {
        if (v.categoria && v.categoria.trim() !== '') todasCategorias.add(v.categoria.trim());
    });
    
    const existingCategories = Array.from(todasCategorias).sort();
    const tabs = ['Todas', ...existingCategories];

    const handleTabChange = (tab) => {
        setSelectedTab(tab);
        setCurrentPhotoPage(1);
        setCurrentVideoPage(1);
        setSelectedFotos([]);
        setSelectedVideos([]);
    };

    const basePhotoList = selectedTab === 'Todas' 
        ? rawPhotoList 
        : rawPhotoList.filter(f => f.categoria?.trim() === selectedTab);

    const baseVideoList = selectedTab === 'Todas' 
        ? rawVideoList 
        : rawVideoList.filter(v => v.categoria?.trim() === selectedTab);

    const [currentPhotoPage, setCurrentPhotoPage] = useState(1);
    const totalPhotoPages = Math.ceil(basePhotoList.length / itensPorPagina);
    const currentPhotos = basePhotoList.slice((currentPhotoPage - 1) * itensPorPagina, currentPhotoPage * itensPorPagina);

    const handlePhotoPageChange = (novaPagina) => {
        setCurrentPhotoPage(novaPagina);
        window.scrollTo({ top: 300, behavior: 'smooth' });
    };

    const [currentVideoPage, setCurrentVideoPage] = useState(1);
    const totalVideoPages = Math.ceil(baseVideoList.length / itensPorPagina);
    const currentVideos = baseVideoList.slice((currentVideoPage - 1) * itensPorPagina, currentVideoPage * itensPorPagina);

    const handleVideoPageChange = (novaPagina) => {
        setCurrentVideoPage(novaPagina);
        window.scrollTo({ top: 800, behavior: 'smooth' }); 
    };

    const toggleFotoSelection = (fotoId) => {
        setSelectedFotos(prev => prev.includes(fotoId) ? prev.filter(f_id => f_id !== fotoId) : [...prev, fotoId]);
    };
    
    const toggleVideoSelection = (videoId) => {
        setSelectedVideos(prev => prev.includes(videoId) ? prev.filter(v_id => v_id !== videoId) : [...prev, videoId]);
    };

    const handleSelectAllVisible = () => {
        const photosIds = currentPhotos.map(f => f.id);
        const videosIds = currentVideos.map(v => v.id);
        setSelectedFotos(photosIds);
        setSelectedVideos(videosIds);
    };

    const handleDeselectAll = () => {
        setSelectedFotos([]);
        setSelectedVideos([]);
    };

    const clearSelection = () => {
        setSelectedFotos([]);
        setSelectedVideos([]);
        setIsSelectionMode(false);
    };

    const handleBulkDeleteClick = () => {
        const total = selectedFotos.length + selectedVideos.length;
        if (total === 0) return;
        setIsBulkDeleteModalOpen(true);
    };

    const executeBulkDelete = async () => {
        localStorage.removeItem(`album_${id}_fotos_enviadas`);
        localStorage.removeItem(`album_${id}_videos_enviados`);
        setIsBulkDeleteModalOpen(false); 
        toast.info("A excluir arquivos selecionados, aguarde...");
        try {
            const photoPromises = selectedFotos.map(fotoId => axiosInstance.delete(`/dashboard/fotos/${fotoId}/`));
            const videoPromises = selectedVideos.map(videoId => axiosInstance.delete(`/dashboard/videos/${videoId}/`));
            
            await Promise.all([...photoPromises, ...videoPromises]);
            toast.success("Todos os itens selecionados foram excluídos com sucesso!");
            clearSelection();
            fetchAlbumDetails();
        } catch (error) {
            toast.error("Ocorreu um erro ao excluir alguns arquivos. Podem estar vinculados a uma venda.");
            fetchAlbumDetails(); 
        }
    };

    const handleDeleteCategoryClick = (categoriaNome) => {
        if (categoriaNome === 'Todas') return;
        setCategoryToDelete(categoriaNome);
        setIsCategoryDeleteModalOpen(true);
    };

    const executeDeleteCategory = async () => {
        localStorage.removeItem(`album_${id}_fotos_enviadas`);
        localStorage.removeItem(`album_${id}_videos_enviados`);
        const fotosNaCategoria = rawPhotoList.filter(f => f.categoria?.trim() === categoryToDelete);
        const videosNaCategoria = rawVideoList.filter(v => v.categoria?.trim() === categoryToDelete);
        

        setIsCategoryDeleteModalOpen(false); 
        toast.info(`A excluir a pasta "${categoryToDelete}"...`);
        try {
            const photoPromises = fotosNaCategoria.map(f => axiosInstance.delete(`/dashboard/fotos/${f.id}/`));
            const videoPromises = videosNaCategoria.map(v => axiosInstance.delete(`/dashboard/videos/${v.id}/`));
            
            await Promise.all([...photoPromises, ...videoPromises]);
            toast.success(`Pasta "${categoryToDelete}" e todo o seu conteúdo foram excluídos!`);
            setSelectedTab('Todas');
            setCategoryToDelete(null);
            fetchAlbumDetails();
        } catch (error) {
            toast.error("Erro ao excluir alguns arquivos da pasta.");
            setCategoryToDelete(null);
            fetchAlbumDetails();
        }
    };

    const TEMPO_FILA_CELERY_MS = 10 * 60 * 1000;

    // 🚀 Função auxiliar para verificar se a foto já foi enviada para este álbum
    const verificarSeFotoJaExiste = (file) => {
        const agora = Date.now();
        const chaveHistorico = `album_${id}_fotos_enviadas`;
        const historicoSalvo = JSON.parse(localStorage.getItem(chaveHistorico) || '[]');
        const identificadorArquivo = `${file.name}_${file.size}`;

        // Limpa do localStorage os envios que já passaram de 10 minutos (já saíram da fila do Celery)
        const historicoRecente = historicoSalvo.filter(item => 
            item.timestamp && (agora - item.timestamp) < TEMPO_FILA_CELERY_MS
        );

        // 1. Se foi enviada há menos de 10 minutos, ainda pode estar na fila do Celery: respeita o localStorage
        if (historicoRecente.some(item => item.id === identificadorArquivo)) {
            return true;
        }

        // Remove a extensão, tira acentos, troca espaços por "_" e remove símbolos como ( )
        const nomeBase = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
        const nomeFormatadoDjango = nomeBase
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Remove acentos (ex: ã -> a, ç -> c)
            .replace(/\s+/g, '_')                             // Troca espaços por _
            .replace(/[^a-zA-Z0-9_-]/g, '')                   // Remove parênteses e símbolos especiais
            .toLowerCase();

        const jaExisteNoBanco = (album?.fotos || []).some(foto => {
            const url = (foto.imagem_url || '').toLowerCase();
            return url.includes(nomeFormatadoDjango);
        });

        return jaExisteNoBanco;
    };

    // 🚀 Salva a foto no histórico temporário com a hora exata do envio
    const registrarFotoEnviada = (file) => {
        const agora = Date.now();
        const chaveHistorico = `album_${id}_fotos_enviadas`;
        const historicoSalvo = JSON.parse(localStorage.getItem(chaveHistorico) || '[]');
        const identificadorArquivo = `${file.name}_${file.size}`;
        
        const historicoLimpo = historicoSalvo.filter(item => 
            item.timestamp && (agora - item.timestamp) < TEMPO_FILA_CELERY_MS && item.id !== identificadorArquivo
        );

        historicoLimpo.push({ id: identificadorArquivo, timestamp: agora });
        localStorage.setItem(chaveHistorico, JSON.stringify(historicoLimpo));
    };

    const handlePhotoSubmit = async (e) => {
        e.preventDefault();
        
        if (fotoFiles.length === 0) { 
            toast.info("Selecione pelo menos uma foto."); 
            return; 
        }
        
        if ((uploadDestino === 'ambos' || uploadDestino === 'ftp') && selectedJornais.length === 0) {
            toast.error("Selecione pelo menos um jornal parceiro na lista!");
            return;
        }

        const todosArquivos = Array.from(fotoFiles);

        // 🚀 FILTRO DE DUPLICADAS (Ignora as que já foram enviadas se o destino não for apenas FTP)
        let arquivosParaEnviar = todosArquivos;
        if (uploadDestino !== 'ftp') {
            arquivosParaEnviar = todosArquivos.filter(file => !verificarSeFotoJaExiste(file));
            const qtdIgnoradas = todosArquivos.length - arquivosParaEnviar.length;

            if (qtdIgnoradas > 0) {
                toast.info(`⏭️ ${qtdIgnoradas} foto(s) repetida(s) foram ignoradas automaticamente.`);
            }

            if (arquivosParaEnviar.length === 0) {
                toast.warning("Todas as fotos selecionadas já foram enviadas para este álbum!");
                setFotoFiles([]);
                return;
            }
        }

        setIsUploadingFotos(true);
        setFailedFiles([]); // Limpa a lista de erros anterior
        
        let fotosEnviadasComSucesso = 0;
        const listaDeFalhas = []; // Guarda os objetos File que deram erro

        const CONCURRENCY_LIMIT = 5; 

        for (let i = 0; i < arquivosParaEnviar.length; i += CONCURRENCY_LIMIT) {
            const loteAtual = arquivosParaEnviar.slice(i, i + CONCURRENCY_LIMIT);
            const numFinal = Math.min(i + CONCURRENCY_LIMIT, arquivosParaEnviar.length);
            
            setUploadStatusMsg(`A enviar fotos ${i + 1} a ${numFinal} de ${arquivosParaEnviar.length}...`);
            
            const promessasDeUpload = loteAtual.map(async (file) => {
                try {
                    // PASSO 1: Pedir a Presigned URL ao Django
                    const presignedRes = await axiosInstance.post('/dashboard/get-presigned-url/', {
                        file_name: file.name,
                        content_type: file.type,
                        tipo: 'foto'
                    });
                    
                    const { presigned_url, file_key } = presignedRes.data;

                    // PASSO 2: Enviar a Foto DIRETAMENTE para o Cloudflare R2 / S3
                    await axios.put(presigned_url, file, {
                        headers: { 'Content-Type': file.type }
                    });

                    // PASSO 3: Avisar o Django e criar registo
                    await axiosInstance.post('/fotos/upload/', {
                        file_key: file_key,
                        album: id,
                        destino_upload: uploadDestino,
                        categoria: fotoCategoria,
                        preco: fotoPreco,
                        legenda: fotoLegenda,
                        jornais: selectedJornais.length > 0 ? selectedJornais.join(',') : '',
                        ftp_titulo: file.name,
                    });

                    // Registra que esta foto específica foi enviada com sucesso
                    if (uploadDestino !== 'ftp') {
                        registrarFotoEnviada(file);
                    }

                    return { status: 'sucesso', file };
                } catch (error) {
                    console.error(`Erro no upload da foto ${file.name}:`, error);
                    return { status: 'erro', file };
                }
            });

            const resultadosDoLote = await Promise.allSettled(promessasDeUpload);
            
            resultadosDoLote.forEach(resultado => {
                if (resultado.status === 'fulfilled' && resultado.value.status === 'sucesso') {
                    fotosEnviadasComSucesso++;
                } else if (resultado.status === 'fulfilled' && resultado.value.status === 'erro') {
                    listaDeFalhas.push(resultado.value.file);
                }
            });
        }
        
        setIsUploadingFotos(false);
        setUploadStatusMsg('');
        
        // 🚀 VERIFICAÇÃO FINAL DE ERROS
        if (listaDeFalhas.length > 0) {
            setFailedFiles(listaDeFalhas);
            // Deixa apenas as fotos que falharam prontas para reenvio imediato!
            setFotoFiles(listaDeFalhas); 
            toast.warning(`${fotosEnviadasComSucesso} enviadas com sucesso. ${listaDeFalhas.length} falharam (veja a lista abaixo).`);
        } else {
            toast.success(`Sucesso! Todas as ${fotosEnviadasComSucesso} foto(s) foram enviadas.`);
            setActiveGlobalModal(null); 
            setFotoFiles([]);
            setFailedFiles([]);
            setSelectedJornais([]);
            setUploadDestino('site');
        }
        
        fetchAlbumDetails();
        if (uploadDestino !== 'ftp' && fotosEnviadasComSucesso > 0) startPolling(); 
    };

    const verificarSeVideoJaExiste = (file, listaAtualStaged = []) => {
        const jaEstaNaFila = listaAtualStaged.some(
            v => v.videoFile.name === file.name && v.videoFile.size === file.size
        );
        if (jaEstaNaFila) return true;

        const agora = Date.now();
        const chaveHistorico = `album_${id}_videos_enviados`;
        const historicoSalvo = JSON.parse(localStorage.getItem(chaveHistorico) || '[]');
        const identificadorArquivo = `${file.name}_${file.size}`;

        const historicoRecente = historicoSalvo.filter(item => 
            item.timestamp && (agora - item.timestamp) < TEMPO_FILA_CELERY_MS
        );
        
        if (historicoRecente.some(item => item.id === identificadorArquivo)) {
            return true;
        }

        // Remove a extensão, tira acentos, troca espaços por "_" e remove símbolos como ( )
        const nomeBase = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
        const nomeFormatadoDjango = nomeBase
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Remove acentos (ex: ã -> a, ç -> c)
            .replace(/\s+/g, '_')                             // Troca espaços por _
            .replace(/[^a-zA-Z0-9_-]/g, '')                   // Remove parênteses e símbolos especiais
            .toLowerCase();

        const jaExisteNoBanco = (album?.videos || []).some(video => {
            const urlPreview = (video.arquivo_preview_url || '').toLowerCase();
            const urlMiniatura = (video.miniatura_url || '').toLowerCase();
            return urlPreview.includes(nomeFormatadoDjango) || urlMiniatura.includes(nomeFormatadoDjango);
        });

        return jaExisteNoBanco;
    };

    // 🚀 Salva o vídeo no histórico temporário com a hora exata do envio
    const registrarVideoEnviado = (file) => {
        const agora = Date.now();
        const chaveHistorico = `album_${id}_videos_enviados`;
        const historicoSalvo = JSON.parse(localStorage.getItem(chaveHistorico) || '[]');
        const identificadorArquivo = `${file.name}_${file.size}`;
        
        const historicoLimpo = historicoSalvo.filter(item => 
            item.timestamp && (agora - item.timestamp) < TEMPO_FILA_CELERY_MS && item.id !== identificadorArquivo
        );

        historicoLimpo.push({ id: identificadorArquivo, timestamp: agora });
        localStorage.setItem(chaveHistorico, JSON.stringify(historicoLimpo));
    };

    const handleVideoSelect = (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        setFailedVideos([]); // Limpa avisos de erro anteriores

        // Filtra apenas os vídeos inéditos
        const arquivosNovos = files.filter(file => !verificarSeVideoJaExiste(file, stagedVideos));
        const qtdIgnorados = files.length - arquivosNovos.length;

        if (qtdIgnorados > 0) {
            toast.info(`⏭️ ${qtdIgnorados} vídeo(s) repetido(s) já enviado(s) ou na fila foram ignorados.`);
        }

        if (arquivosNovos.length === 0) {
            e.target.value = ''; // Limpa o input file
            return;
        }

        const newStagedVideos = arquivosNovos.map(file => ({
            id: Date.now() + Math.random(),
            videoFile: file,
            titulo: '',
            preco: '50.00'
        }));

        setStagedVideos(prev => [...prev, ...newStagedVideos]);
        e.target.value = ''; // Reseta o input para permitir selecionar novamente se necessário
    };

    const handleStagedVideoChange = (videoId, field, value) => { 
        setStagedVideos(prev => prev.map(video => (video.id === videoId ? { ...video, [field]: value } : video))); 
    };

    const removeStagedVideo = (videoId) => { 
        setStagedVideos(prev => prev.filter(video => video.id !== videoId)); 
        setFailedVideos(prev => prev.filter(video => video.id !== videoId));
    };

    // =========================================================================================
    // 🚀 LÓGICA DE UPLOAD DIRECT-TO-S3 (VÍDEOS) COM LOTES E CONTROLE DE FALHAS
    // =========================================================================================
    const handleVideoSubmit = async (e) => {
        e.preventDefault();
        if (stagedVideos.length === 0) return;
        
        setIsUploadingVideos(true);
        setFailedVideos([]);
        
        let videosEnviados = 0;
        const listaDeFalhas = [];
        
        const CONCURRENCY_LIMIT = 2;

        for (let i = 0; i < stagedVideos.length; i += CONCURRENCY_LIMIT) {
            const lote = stagedVideos.slice(i, i + CONCURRENCY_LIMIT);
            setUploadProgressVideos(i + 1);
            
            const lotePromises = lote.map(async (video) => {
                try {
                    // PASSO 1: Pedir URL
                    const presignedRes = await axiosInstance.post('/dashboard/get-presigned-url/', {
                        file_name: video.videoFile.name,
                        content_type: video.videoFile.type,
                        tipo: 'video'
                    });
                    
                    const { presigned_url, file_key } = presignedRes.data;

                    // PASSO 2: S3 Upload Direto
                    await axios.put(presigned_url, video.videoFile, {
                        headers: { 'Content-Type': video.videoFile.type }
                    });

                    // PASSO 3: Gravar Registo
                    await axiosInstance.post('/dashboard/videos/upload/', {
                        file_key: file_key,
                        album: id,
                        titulo: video.titulo,
                        preco: video.preco,
                        categoria: videoCategoria
                    });

                    // Registra no histórico local que este vídeo subiu com sucesso
                    registrarVideoEnviado(video.videoFile);

                    return { status: 'sucesso', video };
                } catch (error) {
                    console.error(`Erro ao enviar o vídeo ${video.videoFile.name}:`, error);
                    return { status: 'erro', video };
                }
            });

            const resultados = await Promise.allSettled(lotePromises);
            
            resultados.forEach(resultado => {
                if (resultado.status === 'fulfilled' && resultado.value.status === 'sucesso') {
                    videosEnviados++;
                } else if (resultado.status === 'fulfilled' && resultado.value.status === 'erro') {
                    listaDeFalhas.push(resultado.value.video);
                }
            });
        }
        
        setIsUploadingVideos(false);

        // 🚀 VERIFICAÇÃO FINAL DE ERROS DOS VÍDEOS
        if (listaDeFalhas.length > 0) {
            setFailedVideos(listaDeFalhas);
            // Mantém na lista de stagedVideos APENAS os que deram erro (preservando título e preço digitados)
            setStagedVideos(listaDeFalhas);
            toast.warning(`${videosEnviados} vídeo(s) enviado(s). ${listaDeFalhas.length} falharam (veja a lista abaixo).`);
        } else {
            toast.success(`Sucesso! Todos os ${videosEnviados} vídeo(s) foram enviados para a nuvem.`);
            setStagedVideos([]);
            setFailedVideos([]);
            setActiveGlobalModal(null); 
        }

        fetchAlbumDetails();
        if (videosEnviados > 0) startPolling();
    };

    const handleToggleArchivePhotoClick = (foto) => { setFotoParaMudar(foto); setIsConfirmModalOpen(true); };
    const confirmarArquivamentoFoto = async () => {
        const acao = fotoParaMudar.is_arquivado ? 'desarquivar' : 'arquivar';
        try {
            await axiosInstance.post(`/dashboard/fotos/${fotoParaMudar.id}/${acao}/`);
            fetchAlbumDetails();
            toast.success(`Sucesso.`);
        } catch (error) { } 
        finally { setIsConfirmModalOpen(false); setFotoParaMudar(null); }
    };

    const handleSetCover = async (fotoId) => {
        try {
            await axiosInstance.post(`/dashboard/albuns/${id}/definir_capa/`, { foto_id: fotoId });
            fetchAlbumDetails();
            toast.success("Capa updated.");
        } catch (error) { }
    };
    
    const handleDeleteMediaClick = (mediaId, type) => { setMediaToDelete({ id: mediaId, type }); setIsDeleteModalOpen(true); };
    
    const handleDownloadOriginal = async (fotoId) => {
        try {
            toast.info("Preparando arquivo para download...");
            const response = await axiosInstance.get(`/dashboard/fotos/${fotoId}/baixar_original/`);
            const urlDownload = response.data.url_download;
            
            const link = document.createElement('a');
            link.href = urlDownload;
            link.setAttribute('download', ''); 
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
        } catch (error) {
            console.error("Erro ao baixar a foto original:", error);
            toast.error("Não foi possível gerar o link de download no momento.");
        }
    };
    
    const confirmDeleteMedia = async () => {
        localStorage.removeItem(`album_${id}_fotos_enviadas`);
        localStorage.removeItem(`album_${id}_videos_enviados`);
        try {
            await axiosInstance.delete(`/dashboard/${mediaToDelete.type}s/${mediaToDelete.id}/`);
            fetchAlbumDetails();
            toast.success(`Excluído com sucesso.`);
        } catch (error) { 
            toast.error("Erro ao apagar. Pode já estar vinculada a uma venda.");
        } finally { setIsDeleteModalOpen(false); setMediaToDelete(null); }
    };

    const handleEditSubmit = async (mediaId, formData) => {
        try {
            const dataToSubmit = mediaType === 'video' ? { titulo: formData.legenda, preco: formData.preco } : formData;
            await axiosInstance.patch(`/dashboard/${mediaType}s/${mediaId}/`, dataToSubmit);
            setEditingMedia(null);
            fetchAlbumDetails();
            toast.success("Atualizado com sucesso!");
        } catch (error) { }
    };

    const openEditForm = (media, type) => { setEditingMedia(media); setMediaType(type); };

    const handleBulkUpdatePhotos = async (e) => {
        e.preventDefault();
        try {
            const response = await axiosInstance.post(`/dashboard/albuns/${id}/bulk_update_photos/`, { preco: newPhotoPrice });
            toast.success(response.data.status);
            fetchAlbumDetails();
            setNewPhotoPrice('');
            setActiveGlobalModal(null); 
        } catch (error) { toast.error("Erro ao atualizar."); }
    };

    const handleBulkUpdateVideos = async (e) => {
        e.preventDefault();
        try {
            const response = await axiosInstance.post(`/dashboard/albuns/${id}/bulk_update_videos/`, { preco: newVideoPrice });
            toast.success(response.data.status);
            fetchAlbumDetails();
            setNewVideoPrice('');
            setActiveGlobalModal(null); 
        } catch (error) { toast.error("Erro ao atualizar."); }
    };

    if (loading) return <p className="page-subtitle" style={{ padding: '20px' }}>Carregando...</p>;
    if (!album) return <p className="page-subtitle" style={{ padding: '20px' }}>Álbum não encontrado.</p>;

    return (
        <div className="dashboard-page-content detail-page-wrapper" style={{ paddingBottom: isSelectionMode ? '80px' : '0' }}>
            
            <header className="dashboard-header-card">
                <div className="detail-header-info">
                    <h1 className="dashboard-header-title">{album.titulo}</h1>
                    {album.descricao && <p className="dashboard-header-text detail-desc">{album.descricao}</p>}
                    
                    <p className="dashboard-header-text detail-meta">
                        <strong>Fotógrafo:</strong> {album.fotografo} | <strong>Data:</strong> {new Date(album.data_evento).toLocaleDateString()}
                        {album.local && <> | <strong>Local:</strong> {album.local}</>}
                    </p>
                </div>
                
                <div className="detail-header-actions">
                    
                    <button 
                        className="button-outline mobile-actions-trigger" 
                        onClick={() => setIsMobileActionsMenuOpen(true)}
                    >
                        Opções do álbum
                    </button>

                    <div className="desktop-actions-group">
                        <Link to="/dashboard/albuns" className="button-outline">Voltar</Link>
                        <button onClick={() => setActiveGlobalModal('uploadFotos')} className="button-outline">+ Fotos</button>
                        <button onClick={() => setActiveGlobalModal('uploadVideos')} className="button-outline">+ Vídeos</button>
                        <button onClick={() => setActiveGlobalModal('bulkEditFotos')} className="button-outline">Editar R$ (Fotos)</button>
                        <button onClick={() => setActiveGlobalModal('bulkEditVideos')} className="button-outline">Editar R$ (Vídeos)</button>
                        <button onClick={handleCopyAlbumLink} className="button-outline">Copiar Link</button>
                        <Link to={`/dashboard/albuns/${id}/arte-promocional`} className="button-outline">Click & Share</Link>
                        
                        <button 
                            className="button-outline"
                            onClick={() => setIsSelectionMode(!isSelectionMode)} 
                        >
                            {isSelectionMode ? 'Cancelar seleção' : 'Seleção múltipla'}
                        </button>
                    </div>
                </div>
            </header>          
            
            {tabs.length > 1 && (
                <div className="detail-tabs-wrapper">
                    {tabs.map(tab => {
                        const isActive = selectedTab === tab;
                        return (
                            <div key={tab} className={`detail-tab-item ${isActive ? 'active' : ''}`}>
                                <button
                                    onClick={() => handleTabChange(tab)}
                                    className="detail-tab-btn"
                                >
                                    {tab}
                                </button>
                                {isActive && tab !== 'Todas' && (
                                    <button 
                                        onClick={() => handleDeleteCategoryClick(tab)}
                                        title={`Excluir a pasta "${tab}" e todos os seus arquivos`}
                                        className="detail-tab-delete-btn"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <h3 className="detail-section-title">Galeria de fotos ({basePhotoList.length})</h3>
            <div className="media-grid">
                {currentPhotos.map(foto => {
                    const isSelected = selectedFotos.includes(foto.id);
                    return (
                        <div 
                            key={foto.id} 
                            className={`dashboard-media-card ${foto.is_arquivado ? 'archived' : ''} ${isSelected ? 'selected' : ''}`}
                            onClick={() => isSelectionMode && toggleFotoSelection(foto.id)}
                            style={{ cursor: isSelectionMode ? 'pointer' : 'default' }}
                        >
                            {isSelectionMode && (
                                <div className="media-checkbox-overlay">
                                    <input type="checkbox" checked={isSelected} readOnly className="custom-checkbox" />
                                </div>
                            )}

                            <div className="dashboard-media-image">
                               <img src={foto.imagem_url} alt={foto.legenda} style={{ transform: `rotate(${foto.rotacao}deg)` }} />
                            </div>
                            <div className="dashboard-media-info">
                                <p className="media-price-text">R$ {parseFloat(foto.preco).toFixed(2)}</p>
                                {foto.is_arquivado && <span className="status-archived-small">Arquivado</span>}
                                <div className="media-actions-row">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); setActionModalMedia(foto); setActionModalType('foto'); }} 
                                        disabled={isSelectionMode}
                                        className={`button-outline media-options-btn ${isSelectionMode ? 'disabled-opacity' : ''}`}
                                    >
                                        Opções
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            
            {basePhotoList.length === 0 && <p className="detail-empty-msg">Nenhuma foto nesta categoria.</p>}

            <CustomPagination 
                currentPage={currentPhotoPage} 
                totalPages={totalPhotoPages} 
                onPageChange={handlePhotoPageChange} 
            />

            <h3 className="detail-section-title" style={{ marginTop: '40px' }}>Galeria de vídeos ({baseVideoList.length})</h3>
            <div className="media-grid" style={{paddingBottom: '2rem'}}>
                {currentVideos.map(video => (
                    <DashboardVideoPreviewCard 
                        key={video.id} 
                        video={video} 
                        setActionModalMedia={setActionModalMedia} 
                        setActionModalType={setActionModalType}
                        isSelectionMode={isSelectionMode}
                        isSelected={selectedVideos.includes(video.id)}
                        onToggleSelect={toggleVideoSelection}
                    />
                ))}
            </div>

            {baseVideoList.length === 0 && <p className="detail-empty-msg">Nenhum vídeo nesta categoria.</p>}

            <CustomPagination 
                currentPage={currentVideoPage} 
                totalPages={totalVideoPages} 
                onPageChange={handleVideoPageChange} 
            />

            {isSelectionMode && (
                <div className="floating-action-bar bulk-selection-bar">
                    
                    <span className="floating-bar-text">
                        {selectedFotos.length + selectedVideos.length} item(s) selecionado(s)
                    </span>
                    
                    <div className="bulk-selection-actions">
                        <button onClick={handleSelectAllVisible} className="bulk-btn bulk-btn-dark">
                            Selecionar tudo (Página)
                        </button>
                        
                        <button 
                            onClick={handleDeselectAll} 
                            disabled={selectedFotos.length === 0 && selectedVideos.length === 0}
                            className="bulk-btn bulk-btn-outline"
                        >
                            Deselecionar tudo
                        </button>

                        <button 
                            onClick={handleBulkDeleteClick} 
                            disabled={selectedFotos.length === 0 && selectedVideos.length === 0} 
                            className="bulk-btn bulk-btn-danger"
                        >
                            Apagar selecionados
                        </button>

                        <button onClick={clearSelection} className="bulk-btn bulk-btn-exit">
                            Sair do modo seleção
                        </button>
                    </div>

                </div>
            )}

            {activeGlobalModal === 'uploadFotos' && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content">
                        <div className="dash-modal-header">
                            <h3 className="dash-modal-title">✙ Adicionar novas fotos</h3>
                            <button type="button" onClick={() => { setActiveGlobalModal(null); setFailedFiles([]); }} disabled={isUploadingFotos} className="dash-modal-close">✖</button>
                        </div>
                        <form onSubmit={handlePhotoSubmit} className="modal-form-flex">
                            
                            {meusJornais.length > 0 && (
                                <div className="modal-input-group">
                                    <label className="modal-label">Para onde quer enviar essas fotos?</label>
                                    <select 
                                        value={uploadDestino} 
                                        onChange={(e) => {
                                            setUploadDestino(e.target.value);
                                            if(e.target.value === 'site') setSelectedJornais([]); 
                                        }} 
                                        className="modal-input"
                                    >
                                        <option value="site">Salvar APENAS na minha loja (site)</option>
                                        <option value="ambos">Salvar na loja + Enviar para jornais (FTP)</option>
                                        <option value="ftp">Enviar APENAS para jornais (não salvar no site)</option>
                                    </select>
                                </div>
                            )}

                            <div className="modal-input-group">
                                <label className="modal-label">
                                    Organizar em aba / Sub-pasta (opcional)
                                </label>

                                {existingCategories.length > 0 && (
                                    <select
                                        value={existingCategories.includes(fotoCategoria) ? fotoCategoria : 'nova'}
                                        onChange={(e) => {
                                            if (e.target.value === 'nova') setFotoCategoria('');
                                            else setFotoCategoria(e.target.value);
                                        }}
                                        disabled={isUploadingFotos}
                                        className={`modal-input ${(!existingCategories.includes(fotoCategoria) || fotoCategoria === '') ? 'modal-input-mb' : ''}`}
                                    >
                                        <option value="nova">Criar nova aba / Sub-pasta...</option>
                                        {existingCategories.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                )}

                                {(!existingCategories.includes(fotoCategoria) || existingCategories.length === 0) && (
                                    <input 
                                        type="text" 
                                        placeholder="Ex: Jogo 1 - Brasil x Argentina" 
                                        value={fotoCategoria}
                                        onChange={(e) => setFotoCategoria(e.target.value)}
                                        disabled={isUploadingFotos}
                                        className="modal-input"
                                    />
                                )}
                            </div>

                            <div className="modal-dropzone">
                                <label htmlFor="photo-upload" className="create-button dropzone-btn">Selecionar ficheiros...</label>
                                <input 
                                    id="photo-upload" 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={(e) => {
                                        setFotoFiles(e.target.files);
                                        setFailedFiles([]); // Limpa avisos de erro anteriores ao escolher novos arquivos
                                    }} 
                                    multiple 
                                    disabled={isUploadingFotos} 
                                    style={{ display: 'none' }} 
                                />
                                {fotoFiles.length > 0 && failedFiles.length === 0 && (
                                    <p className="dropzone-success-msg">{fotoFiles.length} foto(s) pronta(s) para envio</p>
                                )}
                            </div>
                            
                            {uploadDestino !== 'ftp' && (
                                <div className="modal-row-flex">
                                    <div className="modal-col-2">
                                        <label className="modal-label">Legenda para o Site (Opcional)</label>
                                        <input type="text" className="modal-input" onChange={(e) => setFotoLegenda(e.target.value)} disabled={isUploadingFotos} />
                                    </div>
                                    <div className="modal-col-1">
                                        <label className="modal-label">Preço de Venda (R$)</label>
                                        <input type="number" step="0.01" className="modal-input" value={fotoPreco} onChange={(e) => setFotoPreco(e.target.value)} required={uploadDestino !== 'ftp'} disabled={isUploadingFotos} />
                                    </div>
                                </div>
                            )}
                            
                            {uploadDestino !== 'site' && meusJornais.length > 0 && (
                                <div className="modal-ftp-box">
                                    <h4 className="ftp-box-title">Envio via FTP (Imprensa)</h4>
                                    <p className="ftp-box-desc">Selecione os jornais para onde deseja enviar estas fotos:</p>
                                    
                                    <div className="ftp-list">
                                        {meusJornais.map(jornal => (
                                            <label key={jornal.id} className="ftp-checkbox-label">
                                                <input type="checkbox" checked={selectedJornais.includes(jornal.id)} onChange={() => toggleJornal(jornal.id)} disabled={isUploadingFotos} className="custom-checkbox" />
                                                {jornal.nome_jornal}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {isUploadingFotos && <div className="modal-upload-status">{uploadStatusMsg}</div>}

                            {/* 🚀 CAIXA DE AVISO DE FOTOS QUE FALHARAM */}
                            {failedFiles.length > 0 && !isUploadingFotos && (
                                <div style={{
                                    backgroundColor: 'rgba(220, 53, 69, 0.1)',
                                    border: '1px solid #dc3545',
                                    borderRadius: '8px',
                                    padding: '12px',
                                    marginBottom: '15px',
                                    color: '#ff6b6b'
                                }}>
                                    <p style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '14px' }}>
                                        ⚠️ {failedFiles.length} foto(s) falharam no envio:
                                    </p>
                                    <ul style={{ 
                                        maxHeight: '120px', 
                                        overflowY: 'auto', 
                                        fontSize: '13px', 
                                        paddingLeft: '20px',
                                        margin: '0 0 8px 0'
                                    }}>
                                        {failedFiles.map((file, idx) => (
                                            <li key={idx}>{file.name}</li>
                                        ))}
                                    </ul>
                                    <p style={{ fontSize: '12px', color: '#ccc', margin: 0 }}>
                                        Elas já estão selecionadas. Basta clicar em <strong>"Reenviar fotos com erro"</strong> abaixo ou selecionar a pasta novamente.
                                    </p>
                                </div>
                            )}

                            <div className="modal-actions-row">
                                <button type="button" onClick={() => { setActiveGlobalModal(null); setFailedFiles([]); }} disabled={isUploadingFotos} className="button-outline modal-btn-half">
                                    Voltar
                                </button>
                                <button type="submit" className="create-button modal-btn-half" disabled={isUploadingFotos || fotoFiles.length === 0} style={{ opacity: isUploadingFotos ? 0.6 : 1 }}>
                                    {isUploadingFotos 
                                        ? 'A enviar em lotes...' 
                                        : failedFiles.length > 0 
                                            ? `Reenviar ${failedFiles.length} foto(s) com erro` 
                                            : `Enviar fotos`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {activeGlobalModal === 'uploadVideos' && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content">
                        <div className="dash-modal-header">
                            <h3 className="dash-modal-title">✙ Adicionar novos vídeos</h3>
                            <button type="button" onClick={() => { setActiveGlobalModal(null); setFailedVideos([]); }} disabled={isUploadingVideos} className="dash-modal-close">✖</button>
                        </div>
                        <div className="modal-form-flex">
                            
                            <div className="modal-input-group">
                                <label className="modal-label">
                                    Organizar em aba / Sub-pasta (opcional)
                                </label>

                                {existingCategories.length > 0 && (
                                    <select
                                        value={existingCategories.includes(videoCategoria) ? videoCategoria : 'nova'}
                                        onChange={(e) => {
                                            if (e.target.value === 'nova') setVideoCategoria('');
                                            else setVideoCategoria(e.target.value);
                                        }}
                                        disabled={isUploadingVideos}
                                        className={`modal-input ${(!existingCategories.includes(videoCategoria) || videoCategoria === '') ? 'modal-input-mb' : ''}`}
                                    >
                                        <option value="nova">Criar nova aba / Sub-pasta...</option>
                                        {existingCategories.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                )}

                                {(!existingCategories.includes(videoCategoria) || existingCategories.length === 0) && (
                                    <input 
                                        type="text" 
                                        placeholder="Ex: Entrevistas" 
                                        value={videoCategoria}
                                        onChange={(e) => setVideoCategoria(e.target.value)}
                                        disabled={isUploadingVideos}
                                        className="modal-input"
                                    />
                                )}
                            </div>

                            <div className="modal-dropzone">
                                <label htmlFor="video-upload" className="create-button dropzone-btn">Selecionar ficheiros de vídeo...</label>
                                <input id="video-upload" type="file" accept="video/*" onChange={handleVideoSelect} multiple disabled={isUploadingVideos} style={{ display: 'none' }} />
                            </div>
                            
                            {stagedVideos.length > 0 && (
                                <div className="modal-staging-box">
                                    <h4 className="staging-title">Vídeos selecionados:</h4>
                                    {stagedVideos.map((video) => (
                                        <div key={video.id} className="staging-item">
                                            <p className="staging-item-name">{video.videoFile.name}</p>
                                            
                                            <div className="staging-inputs-row">
                                                <input 
                                                    type="text" 
                                                    placeholder="Título do vídeo" 
                                                    value={video.titulo}
                                                    className="modal-input staging-input-title" 
                                                    onChange={(e) => handleStagedVideoChange(video.id, 'titulo', e.target.value)} 
                                                    disabled={isUploadingVideos} 
                                                />
                                                <input 
                                                    type="number" 
                                                    step="0.01" 
                                                    placeholder="Preço R$" 
                                                    value={video.preco} 
                                                    className="modal-input staging-input-price" 
                                                    onChange={(e) => handleStagedVideoChange(video.id, 'preco', e.target.value)} 
                                                    required 
                                                    disabled={isUploadingVideos} 
                                                />
                                            </div>

                                            <button type="button" onClick={() => removeStagedVideo(video.id)} disabled={isUploadingVideos} className="staging-remove-btn">Remover</button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            
                            {isUploadingVideos && (
                                <p className="modal-uploading-text">
                                    A enviar pacote de vídeos ({uploadProgressVideos} de {stagedVideos.length})...
                                </p>
                            )}

                            {/* 🚀 CAIXA DE AVISO DE VÍDEOS QUE FALHARAM */}
                            {failedVideos.length > 0 && !isUploadingVideos && (
                                <div style={{
                                    backgroundColor: 'rgba(220, 53, 69, 0.1)',
                                    border: '1px solid #dc3545',
                                    borderRadius: '8px',
                                    padding: '12px',
                                    marginBottom: '15px',
                                    color: '#ff6b6b'
                                }}>
                                    <p style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '14px' }}>
                                        ⚠️ {failedVideos.length} vídeo(s) falharam no envio:
                                    </p>
                                    <ul style={{ 
                                        maxHeight: '120px', 
                                        overflowY: 'auto', 
                                        fontSize: '13px', 
                                        paddingLeft: '20px',
                                        margin: '0 0 8px 0'
                                    }}>
                                        {failedVideos.map((v) => (
                                            <li key={v.id}>{v.videoFile.name}</li>
                                        ))}
                                    </ul>
                                    <p style={{ fontSize: '12px', color: '#ccc', margin: 0 }}>
                                        Eles continuam na lista acima com os preços e títulos que você definiu. Clique em <strong>"Reenviar"</strong> abaixo para tentar novamente.
                                    </p>
                                </div>
                            )}
                            
                            <div className="modal-actions-row">
                                <button 
                                    type="button" 
                                    onClick={() => { setActiveGlobalModal(null); setFailedVideos([]); }} 
                                    disabled={isUploadingVideos}
                                    className="button-outline modal-btn-half"
                                >
                                    Voltar
                                </button>
                                <button 
                                    onClick={handleVideoSubmit} 
                                    className="create-button modal-btn-half" 
                                    disabled={isUploadingVideos || stagedVideos.length === 0} 
                                    style={{ opacity: isUploadingVideos ? 0.6 : 1 }}
                                >
                                    {isUploadingVideos 
                                        ? 'A enviar...' 
                                        : failedVideos.length > 0 
                                            ? `Reenviar ${failedVideos.length} vídeo(s) com erro`
                                            : `Enviar ${stagedVideos.length} vídeo(s)`}
                                </button>
                            </div>

                        </div>
                    </div>
                </div>
            )}

            {activeGlobalModal === 'bulkEditFotos' && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content">
                        <div className="dash-modal-header">
                            <h3 className="dash-modal-title">Preço de todas as fotos</h3>
                            <button onClick={() => setActiveGlobalModal(null)} className="dash-modal-close">✖</button>
                        </div>
                        <form onSubmit={handleBulkUpdatePhotos} className="modal-form-flex">
                            <p className="modal-desc-text">Atualizar o preço de <strong>todas</strong> as fotos deste álbum de uma só vez.</p>
                            <input type="number" step="0.01" min="0" value={newPhotoPrice} onChange={(e) => setNewPhotoPrice(e.target.value)} placeholder="Novo preço (R$)" required className="modal-input modal-input-large" />
                            <button type="submit" className="create-button modal-btn-large">Confirmar alteração</button>
                        </form>
                    </div>
                </div>
            )}

            {activeGlobalModal === 'bulkEditVideos' && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content">
                        <div className="dash-modal-header">
                            <h3 className="dash-modal-title">Preço de todos os vídeos</h3>
                            <button onClick={() => setActiveGlobalModal(null)} className="dash-modal-close">✖</button>
                        </div>
                        <form onSubmit={handleBulkUpdateVideos} className="modal-form-flex">
                            <p className="modal-desc-text">Atualizar o preço de <strong>todos</strong> os vídeos deste álbum de uma só vez.</p>
                            <input type="number" step="0.01" min="0" value={newVideoPrice} onChange={(e) => setNewVideoPrice(e.target.value)} placeholder="Novo preço (R$)" required className="modal-input modal-input-large" />
                            <button type="submit" className="create-button modal-btn-large">Confirmar alteração</button>
                        </form>
                    </div>
                </div>
            )}

            {actionModalMedia && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content dash-modal-small">
                        <h3 className="modal-action-title">
                            Opções da {actionModalType === 'foto' ? 'foto' : 'vídeo'}
                        </h3>
                        <div className="modal-action-list">
                            {actionModalType === 'foto' && (
                                <>
                                    <button onClick={() => { handleSetCover(actionModalMedia.id); setActionModalMedia(null); }} className="action-btn-cover">Definir como Capa</button>
                                    <button onClick={() => { handleToggleArchivePhotoClick(actionModalMedia); setActionModalMedia(null); }} className="action-btn-archive">{actionModalMedia.is_arquivado ? 'Restaurar Foto na Loja' : 'Arquivar (Ocultar da Loja)'}</button>
                                    <button onClick={() => { handleDownloadOriginal(actionModalMedia.id); setActionModalMedia(null); }} className="action-btn-download">Baixar Arquivo Original</button>
                                </>
                            )}
                            <button onClick={() => { openEditForm(actionModalMedia, actionModalType); setActionModalMedia(null); }} className="action-btn-edit">Editar Informações</button>
                            <button onClick={() => { handleDeleteMediaClick(actionModalMedia.id, actionModalType); setActionModalMedia(null); }} className="action-btn-delete">Excluir Definitivamente</button>
                        </div>
                        <button onClick={() => setActionModalMedia(null)} className="action-btn-back">Voltar</button>
                    </div>
                </div>
            )}

            {editingMedia && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content">
                        <MediaEditForm media={editingMedia} mediaType={mediaType} onSubmit={handleEditSubmit} onCancel={() => setEditingMedia(null)} />
                    </div>
                </div>
            )}
            
            {isMobileActionsMenuOpen && (
                <div className="dash-modal-overlay" style={{zIndex: 9999}}>
                    <div className="dash-modal-content dash-modal-small">
                        <div className="dash-modal-header" style={{marginBottom: '15px'}}>
                            <h3 className="dash-modal-title" style={{fontSize: '1.2rem'}}>Opções do álbum</h3>
                            <button onClick={() => setIsMobileActionsMenuOpen(false)} className="dash-modal-close">✖</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <Link to="/dashboard/albuns" className="button-outline" style={{ textAlign: 'center', textDecoration: 'none', padding: '12px' }}>Voltar aos álbuns</Link>
                            <button onClick={() => { setActiveGlobalModal('uploadFotos'); setIsMobileActionsMenuOpen(false); }} className="button-outline" style={{ padding: '12px' }}>Adicionar fotos</button>
                            <button onClick={() => { setActiveGlobalModal('uploadVideos'); setIsMobileActionsMenuOpen(false); }} className="button-outline" style={{ padding: '12px' }}>Adicionar vídeos</button>
                            <button onClick={() => { setActiveGlobalModal('bulkEditFotos'); setIsMobileActionsMenuOpen(false); }} className="button-outline" style={{ padding: '12px' }}>Editar preço (fotos)</button>
                            <button onClick={() => { setActiveGlobalModal('bulkEditVideos'); setIsMobileActionsMenuOpen(false); }} className="button-outline" style={{ padding: '12px' }}>Editar preço (vídeos)</button>
                            <button onClick={handleCopyAlbumLink} className="button-outline" style={{ padding: '12px' }}>Copiar link do álbum</button>
                            <Link to={`/dashboard/albuns/${id}/arte-promocional`} className="button-outline" style={{ textAlign: 'center', textDecoration: 'none', padding: '12px' }}>Click & Share</Link>
                            
                            <hr style={{width: '100%', border: 'none', borderTop: '1px solid var(--border-color)', margin: '5px 0'}}/>
                            
                            <button 
                                className="button-outline"
                                style={{ padding: '12px', borderColor: isSelectionMode ? '#dc3545' : 'var(--primary-purple)', color: isSelectionMode ? '#dc3545' : 'var(--primary-purple)' }}
                                onClick={() => { setIsSelectionMode(!isSelectionMode); setIsMobileActionsMenuOpen(false); }}
                            >
                                {isSelectionMode ? 'Cancelar seleção múltipla' : 'Ativar seleção múltipla'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isConfirmModalOpen && fotoParaMudar && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content dash-modal-small">
                        <h3 className="dash-modal-title">{fotoParaMudar.is_arquivado ? 'Restaurar Foto?' : 'Arquivar Foto?'}</h3>
                        <p className="dash-modal-text">
                            {fotoParaMudar.is_arquivado ? "Tem certeza que deseja restaurar esta foto?" : "Tem certeza que deseja arquivar esta foto?"}
                        </p>
                        <div className="dash-modal-actions">
                            <button onClick={() => { setIsConfirmModalOpen(false); setFotoParaMudar(null); }} className="modal-btn-cancel">Cancelar</button>
                            <button onClick={confirmarArquivamentoFoto} className={`modal-btn-confirm ${fotoParaMudar.is_arquivado ? 'btn-success' : 'btn-warning'}`}>
                                {fotoParaMudar.is_arquivado ? 'Sim, Restaurar' : 'Sim, Arquivar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isDeleteModalOpen && mediaToDelete && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content dash-modal-small">
                        <h3 className="dash-modal-title text-danger">Excluir {mediaToDelete.type === 'foto' ? 'Foto' : 'Vídeo'}?</h3>
                        <p className="dash-modal-text">
                            Tem certeza que deseja APAGAR {mediaToDelete.type === 'foto' ? 'esta foto' : 'este vídeo'}? Esta ação é PERMANENTE e não pode ser desfeita.
                        </p>
                        <div className="dash-modal-actions">
                            <button onClick={() => { setIsDeleteModalOpen(false); setMediaToDelete(null); }} className="modal-btn-cancel">Cancelar</button>
                            <button onClick={confirmDeleteMedia} className="modal-btn-confirm btn-danger">Sim, Excluir</button>
                        </div>
                    </div>
                </div>
            )}

            {isBulkDeleteModalOpen && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content dash-modal-small">
                        <h3 className="dash-modal-title text-danger">Excluir Arquivos Selecionados?</h3>
                        <p className="dash-modal-text">
                            Tem certeza que deseja APAGAR os <strong>{selectedFotos.length + selectedVideos.length}</strong> arquivo(s) selecionado(s)? Esta ação é PERMANENTE e não pode ser desfeita.
                        </p>
                        <div className="dash-modal-actions">
                            <button onClick={() => setIsBulkDeleteModalOpen(false)} className="modal-btn-cancel">Cancelar</button>
                            <button onClick={executeBulkDelete} className="modal-btn-confirm btn-danger">Sim, Excluir Tudo</button>
                        </div>
                    </div>
                </div>
            )}

            {isCategoryDeleteModalOpen && categoryToDelete && (
                <div className="dash-modal-overlay">
                    <div className="dash-modal-content dash-modal-small">
                        <h3 className="dash-modal-title text-danger">Excluir Pasta Inteira?</h3>
                        <p className="dash-modal-text">
                            ATENÇÃO: Deseja apagar a pasta "<strong>{categoryToDelete}</strong>" e TODOS os seus arquivos permanentemente? Esta ação não pode ser desfeita.
                        </p>
                        <div className="dash-modal-actions">
                            <button onClick={() => { setIsCategoryDeleteModalOpen(false); setCategoryToDelete(null); }} className="modal-btn-cancel">Cancelar</button>
                            <button onClick={executeDeleteCategory} className="modal-btn-confirm btn-danger">Sim, Excluir Tudo</button>
                        </div>
                    </div>
                </div>
            )}
            
        </div>
    );
}

export default DashboardAlbumDetailPage;