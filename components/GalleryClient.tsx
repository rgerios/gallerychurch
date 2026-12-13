"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FolderOpen,
  Play,
  X,
} from "lucide-react";
import type { DriveFolderItem, DriveMediaItem } from "@/app/api/gallery/route";

type FilterType = "all" | "image" | "video";

interface GalleryMediaItem extends DriveMediaItem {
  folderName?: string;
}

interface GalleryResponse {
  folderId: string;
  total: number;
  photosCount: number;
  videosCount: number;
  folders?: DriveFolderItem[];
  items: DriveMediaItem[];
  error?: string;
}

interface GalleryClientProps {
  initialFolderId?: string;
  eventTitle?: string;
  eventSubtitle?: string;
}

const PAGE_SIZE = 20;

export default function GalleryClient({
  initialFolderId = "",
  eventTitle = "Galeria de Fotos & Vídeos",
  eventSubtitle = "Veja e baixe as fotos e vídeos registrados pela equipe de comunicação.",
}: GalleryClientProps) {
  const [events, setEvents] = useState<DriveFolderItem[]>([]);
  const [selectedEventIds, setSelectedEventIds] = useState<Set<string>>(
    new Set()
  );
  const [allItemsByFolder, setAllItemsByFolder] = useState<
    Record<string, GalleryMediaItem[]>
  >({});
  const [rootItems, setRootItems] = useState<GalleryMediaItem[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const fetchFolder = useCallback(async (folder: string) => {
    const res = await fetch(
      `/api/gallery?folderId=${encodeURIComponent(folder.trim())}`
    );
    const data = (await res.json()) as GalleryResponse;
    if (!res.ok || data.error) {
      throw new Error(data.error || "Não foi possível carregar a galeria.");
    }
    return data;
  }, []);

  const loadAll = useCallback(
    async (folder: string) => {
      const trimmed = folder.trim();
      if (!trimmed) {
        setRootItems([]);
        setAllItemsByFolder({});
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      setSelectedIds(new Set());
      setSelectedIndex(null);

      try {
        const rootData = await fetchFolder(trimmed);
        const subFolders = rootData.folders ?? [];
        setEvents(subFolders);
        setRootItems(rootData.items);

        if (subFolders.length > 0) {
          const results = await Promise.all(
            subFolders.map(async (f) => {
              const res = await fetchFolder(f.id);
              const itemsWithFolder: GalleryMediaItem[] = res.items.map(
                (item) => ({
                  ...item,
                  folderName: f.name,
                })
              );
              return [f.id, itemsWithFolder] as const;
            })
          );
          setAllItemsByFolder(Object.fromEntries(results));
        } else {
          setAllItemsByFolder({});
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Erro de conexão ao buscar as mídias."
        );
        setRootItems([]);
        setAllItemsByFolder({});
      } finally {
        setLoading(false);
      }
    },
    [fetchFolder]
  );

  useEffect(() => {
    if (initialFolderId) {
      loadAll(initialFolderId);
    }
  }, [initialFolderId, loadAll]);

  // Itens combinados conforme os eventos selecionados (ou todos se nenhum estiver selecionado)
  const items = useMemo(() => {
    let combined: GalleryMediaItem[] = [];

    if (selectedEventIds.size === 0) {
      combined = [
        ...rootItems,
        ...events.flatMap((ev) => allItemsByFolder[ev.id] ?? []),
      ];
    } else {
      combined = events
        .filter((ev) => selectedEventIds.has(ev.id))
        .flatMap((ev) => allItemsByFolder[ev.id] ?? []);
    }

    return combined.sort((a, b) => {
      const dateA = a.createdTime ? new Date(a.createdTime).getTime() : 0;
      const dateB = b.createdTime ? new Date(b.createdTime).getTime() : 0;
      return dateB - dateA;
    });
  }, [selectedEventIds, rootItems, events, allItemsByFolder]);

  const photosCount = useMemo(
    () => items.filter((item) => item.kind === "image").length,
    [items]
  );
  const videosCount = useMemo(
    () => items.filter((item) => item.kind === "video").length,
    [items]
  );

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((item) => item.kind === filter);
  }, [items, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, safePage]);

  const toggleEvent = (eventId: string) => {
    setSelectedEventIds((prev) => {
      const next = new Set(prev);
      if (next.has(eventId)) {
        next.delete(eventId);
      } else {
        next.add(eventId);
      }
      return next;
    });
    setCurrentPage(1);
    setSelectedIndex(null);
  };

  const clearEvents = () => {
    setSelectedEventIds(new Set());
    setCurrentPage(1);
    setSelectedIndex(null);
  };

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(clamped);
    setSelectedIndex(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDownloadSelected = () => {
    const toDownload = items.filter((item) => selectedIds.has(item.id));
    toDownload.forEach((item, idx) => {
      setTimeout(() => {
        const link = document.createElement("a");
        link.href = item.downloadUrl;
        link.download = item.name;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, idx * 350);
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#1e293b] antialiased relative">
      {/* Plano de fundo suave com a foto da igreja (30% de visibilidade) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src="/bg-igreja.jpg"
          alt=""
          className="h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-[#f8fafc]/55 to-[#f8fafc]/75" />
      </div>

      {/* Navbar Institucional */}
      <nav className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm sticky top-0 z-30">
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
      <header className="relative z-10 bg-[#006837]/30 backdrop-blur-md border-b border-[#006837]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-950">
                {eventTitle}
              </h1>
              <p className="text-slate-900 font-medium mt-2 max-w-2xl text-sm sm:text-base">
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
                    setCurrentPage(1);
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

          {/* Lista de Eventos (Subpastas) */}
          {events.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-950">
                  Eventos disponíveis{" "}
                  <span className="font-medium normal-case text-slate-800">
                    (clique para filtrar ou desmarque para ver todos)
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={clearEvents}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition ${
                    selectedEventIds.size === 0
                      ? "bg-[#006837] text-white border-[#006837] shadow-sm"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Todos os eventos
                </button>
                {events.map((ev) => {
                  const isActive = selectedEventIds.has(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => toggleEvent(ev.id)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition ${
                        isActive
                          ? "bg-[#006837] text-white border-[#006837] shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <FolderOpen className="w-4 h-4" />
                      {ev.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Grade da Galeria (Masonry respeitando proporção original) */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!initialFolderId && !loading && !error && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center shadow-sm">
            <FolderOpen className="h-12 w-12 text-slate-400" />
            <h2 className="mt-4 text-lg font-semibold text-slate-800">
              Álbum ainda não configurado
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Configure a variável de ambiente{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                GOOGLE_DRIVE_FOLDER_ID
              </code>{" "}
              para exibir as fotos e vídeos automaticamente.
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
                <div className="aspect-[4/3] animate-pulse bg-slate-200" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && initialFolderId && filteredItems.length === 0 && !error && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
            Nenhuma mídia encontrada para este filtro.
          </div>
        )}

        {!loading && paginatedItems.length > 0 && (
          <>
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
              {paginatedItems.map((item, pageIdx) => {
                const globalIndex = (safePage - 1) * PAGE_SIZE + pageIdx;
                const isSelected = selectedIds.has(item.id);

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedIndex(globalIndex)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedIndex(globalIndex);
                      }
                    }}
                  className={`group break-inside-avoid bg-white/95 backdrop-blur-sm rounded-2xl overflow-hidden border shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 ease-out cursor-pointer flex flex-col focus:outline-none focus:ring-2 focus:ring-[#006837] ${
                    isSelected
                      ? "border-[#006837] ring-4 ring-[#006837] shadow-xl scale-[0.99]"
                      : "border-slate-200/90 hover:border-[#006837]/40"
                  }`}
                >
                  <div className="relative bg-slate-100 overflow-hidden">
                    <img
                      src={item.thumbnailUrl}
                      alt={item.name}
                      loading="lazy"
                      className="w-full h-auto block transition-all duration-500 ease-out group-hover:scale-105 group-hover:brightness-[1.03]"
                    />

                    {/* Checkbox de seleção */}
                    <button
                      type="button"
                      onClick={(e) => toggleSelect(item.id, e)}
                      aria-label={
                        isSelected ? "Desmarcar arquivo" : "Selecionar arquivo"
                      }
                      className={`absolute top-3 left-3 z-10 flex h-7 w-7 items-center justify-center rounded-lg border transition shadow-sm ${
                        isSelected
                          ? "bg-[#006837] border-[#006837] text-white opacity-100"
                          : "bg-white/90 border-slate-300 text-transparent hover:border-[#006837] opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
                      }`}
                    >
                      <Check className="h-4 w-4 stroke-[2.5]" />
                    </button>

                    {item.kind === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-900/25 group-hover:bg-slate-900/35 transition">
                        <div className="w-12 h-12 rounded-full bg-white text-emerald-800 flex items-center justify-center shadow-lg transition group-hover:scale-110">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    className={`p-4 flex items-center justify-between gap-2 transition-colors duration-200 ${
                      isSelected ? "bg-emerald-50/80" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-slate-900 text-sm font-semibold truncate">
                        {item.folderName ?? item.name}
                      </p>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {item.kind === "video"
                          ? "Vídeo • Google Drive"
                          : "Foto • Tamanho Original"}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#006837] shrink-0 transition-transform duration-200 group-hover:translate-x-1">
                      Ver →
                    </span>
                  </div>
                </div>
              );
            })}
            </div>

            {/* Paginação */}
            {totalPages > 1 && (
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-white/90 backdrop-blur-sm border border-slate-200 px-5 py-3.5 shadow-sm">
                <p className="text-sm text-slate-600">
                  Mostrando{" "}
                  <span className="font-semibold text-slate-900">
                    {paginatedItems.length}/{filteredItems.length}
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-[#006837]">
                    Pág {safePage} de {totalPages}
                  </span>
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage === 1}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage === totalPages}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#006837] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#004d29] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Próxima
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Barra flutuante de Download em lote */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl bg-slate-900 text-white px-5 py-3 shadow-2xl border border-slate-700">
          <span className="text-sm font-medium">
            {selectedIds.size}{" "}
            {selectedIds.size === 1 ? "selecionada" : "selecionadas"}
          </span>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="text-xs text-slate-300 hover:text-white underline underline-offset-2"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={handleDownloadSelected}
            className="inline-flex items-center gap-2 rounded-xl bg-[#006837] hover:bg-[#004d29] px-4 py-2 text-sm font-medium text-white transition shadow"
          >
            <Download className="h-4 w-4" />
            Baixar
          </button>
        </div>
      )}

      {/* Rodapé Institucional */}
      <footer className="relative z-10 bg-[#006837]/30 backdrop-blur-md border-t border-[#006837]/20 py-6 text-center text-sm sm:text-base font-semibold text-slate-950">
        Igreja Presbiteriana da Madalena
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
                  {selectedItem.folderName ?? selectedItem.name}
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
