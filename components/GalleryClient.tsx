"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FolderOpen,
  Loader2,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import type { DriveMediaItem } from "@/app/api/gallery/route";

type FilterType = "all" | "image" | "video";

interface GalleryResponse {
  folderId: string;
  total: number;
  photosCount: number;
  videosCount: number;
  items: DriveMediaItem[];
  error?: string;
}

interface GalleryClientProps {
  initialFolderId?: string;
  eventTitle?: string;
  eventSubtitle?: string;
}

export default function GalleryClient({
  initialFolderId = "",
  eventTitle = "Culto Especial & Confraternização",
  eventSubtitle = "Veja e baixe as fotos e vídeos registrados pela equipe de comunicação. Tudo em um só lugar, sem precisar acessar pastas do Google Drive.",
}: GalleryClientProps) {
  const [folderInput, setFolderInput] = useState(initialFolderId);
  const [activeFolder, setActiveFolder] = useState(initialFolderId);
  const [items, setItems] = useState<DriveMediaItem[]>([]);
  const [photosCount, setPhotosCount] = useState(0);
  const [videosCount, setVideosCount] = useState(0);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const loadGallery = useCallback(async (folder: string) => {
    const trimmed = folder.trim();
    if (!trimmed) {
      setItems([]);
      setPhotosCount(0);
      setVideosCount(0);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/gallery?folderId=${encodeURIComponent(trimmed)}`
      );
      const data = (await res.json()) as GalleryResponse;

      if (!res.ok || data.error) {
        setError(data.error || "Não foi possível carregar a galeria.");
        setItems([]);
        setPhotosCount(0);
        setVideosCount(0);
        return;
      }

      setItems(data.items);
      setPhotosCount(data.photosCount);
      setVideosCount(data.videosCount);
      setActiveFolder(data.folderId);
    } catch {
      setError("Erro de conexão ao buscar as mídias.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialFolderId) {
      loadGallery(initialFolderId);
    }
  }, [initialFolderId, loadGallery]);

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((item) => item.kind === filter);
  }, [items, filter]);

  const selectedItem =
    selectedIndex !== null ? filteredItems[selectedIndex] ?? null : null;

  const handleNext = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev + 1) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const handlePrev = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev - 1 + filteredItems.length) % filteredItems.length;
    });
  }, [filteredItems.length]);

  useEffect(() => {
    if (selectedIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIndex(null);
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedIndex, handleNext, handlePrev]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedIndex(null);
    loadGallery(folderInput);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#1e293b] antialiased">
      {/* Navbar Institucional */}
      <nav className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/logo-ipm.png"
              alt="Igreja Presbiteriana da Madalena"
              className="h-12 sm:h-14 w-auto object-contain"
            />
          </div>
          <a
            href="https://ipmadalena.ipb.org.br/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium bg-[#006837] hover:bg-[#004d29] text-white px-4 py-2.5 rounded-lg transition shadow-sm"
          >
            Ir para o site da igreja
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </nav>

      {/* Cabeçalho do Álbum */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 mb-3">
                📸 Álbum Conectado ao Google Drive
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
                {eventTitle}
              </h1>
              <p className="text-slate-600 mt-2 max-w-2xl text-sm sm:text-base">
                {eventSubtitle}
              </p>
            </div>

            {/* Filtros */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200 self-start">
              {(
                [
                  { id: "all", label: `Todos (${items.length})` },
                  { id: "image", label: `Fotos (${photosCount})` },
                  { id: "video", label: `Vídeos (${videosCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    setSelectedIndex(null);
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    filter === tab.id
                      ? "bg-[#006837] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Barra para carregar pasta do Google Drive */}
          <form
            onSubmit={handleSubmit}
            className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-2xl"
          >
            <div className="relative flex-1">
              <FolderOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={folderInput}
                onChange={(e) => setFolderInput(e.target.value)}
                placeholder="Cole o link da pasta do Google Drive ou o Folder ID..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#006837] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006837]/15"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !folderInput.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#006837] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#004d29] shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Carregar Álbum
            </button>
          </form>
        </div>
      </header>

      {/* Grade da Galeria */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!activeFolder && !loading && !error && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center shadow-sm">
            <FolderOpen className="h-12 w-12 text-slate-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-800">
              Nenhuma pasta carregada
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Cole acima o link público de uma pasta do Google Drive (ou apenas o
              ID da pasta) para exibir as fotos e vídeos aqui.
            </p>
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm"
              >
                <div className="aspect-[16/10] animate-pulse bg-slate-200" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && activeFolder && filteredItems.length === 0 && !error && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
            Nenhuma mídia encontrada para este filtro.
          </div>
        )}

        {!loading && filteredItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, index) => (
              <div
                key={item.id}
                onClick={() => setSelectedIndex(index)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedIndex(index);
                  }
                }}
                className="group bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer flex flex-col focus:outline-none focus:ring-2 focus:ring-[#006837]"
              >
                <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                  <img
                    src={item.thumbnailUrl}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  {item.kind === "video" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/30 group-hover:bg-slate-900/40 transition">
                      <div className="w-12 h-12 rounded-full bg-white text-emerald-800 flex items-center justify-center shadow-lg transition group-hover:scale-110">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-slate-900 text-sm font-semibold truncate">
                      {item.name}
                    </p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {item.kind === "video"
                        ? "Vídeo • Google Drive"
                        : "Foto • Alta Resolução"}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#006837] shrink-0">
                    Ver →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Rodapé Institucional */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        Igreja Presbiteriana da Madalena • Galeria Pública via Google Drive
      </footer>

      {/* Lightbox Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedIndex(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label="Fechar"
            className="absolute top-5 right-5 text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-800 p-2.5 rounded-full border border-slate-700 transition"
          >
            <X className="w-6 h-6" />
          </button>

          {filteredItems.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              aria-label="Anterior"
              className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/80 text-white border border-slate-700 transition hover:bg-slate-800 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          <div
            className="max-w-5xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex justify-center">
              {selectedItem.kind === "image" ? (
                <img
                  src={selectedItem.fullUrl}
                  alt={selectedItem.name}
                  className="max-h-[78vh] max-w-full rounded-xl object-contain shadow-2xl"
                />
              ) : (
                <div className="aspect-video w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-800 bg-black shadow-2xl">
                  <iframe
                    src={selectedItem.embedUrl}
                    title={selectedItem.name}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between w-full max-w-2xl px-2">
              <div className="min-w-0 pr-4">
                <p className="text-white font-medium text-sm sm:text-base truncate">
                  {selectedItem.name}
                </p>
                <p className="text-slate-300 text-xs mt-0.5">
                  {(selectedIndex ?? 0) + 1} de {filteredItems.length} •{" "}
                  {selectedItem.kind === "video" ? "Vídeo" : "Foto"}
                </p>
              </div>
              <a
                href={selectedItem.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#006837] hover:bg-[#004d29] text-white font-medium text-sm transition shadow shrink-0"
              >
                <Download className="w-4 h-4" />
                Baixar
              </a>
            </div>
          </div>

          {filteredItems.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              aria-label="Próximo"
              className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/80 text-white border border-slate-700 transition hover:bg-slate-800 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
