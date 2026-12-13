import { NextRequest, NextResponse } from "next/server";

export interface DriveFolderItem {
  id: string;
  name: string;
  createdTime?: string;
}

export interface DriveMediaItem {
  id: string;
  name: string;
  mimeType: string;
  kind: "image" | "video";
  thumbnailUrl: string;
  fullUrl: string;
  embedUrl: string;
  downloadUrl: string;
  createdTime?: string;
  width?: number;
  height?: number;
}

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webContentLink?: string;
  createdTime?: string;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
  };
}

interface DriveApiResponse {
  nextPageToken?: string;
  files?: DriveApiFile[];
  error?: {
    code?: number;
    message?: string;
  };
}

function extractFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

function upgradeThumbnail(thumbnailLink: string | undefined, fileId: string): string {
  if (thumbnailLink) {
    return thumbnailLink.replace(/=s\d+$/, "=s1200");
  }
  return `https://lh3.googleusercontent.com/d/${fileId}=s1200`;
}

export async function GET(request: NextRequest) {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey === "sua_chave_aqui") {
    return NextResponse.json(
      {
        error:
          "GOOGLE_API_KEY não configurada. Adicione sua chave no arquivo .env.local.",
      },
      { status: 500 }
    );
  }

  const rawFolder = request.nextUrl.searchParams.get("folderId") ?? "";
  const folderId = extractFolderId(rawFolder);

  if (!folderId) {
    return NextResponse.json(
      {
        error:
          "Informe um folderId válido ou um link completo de pasta do Google Drive.",
      },
      { status: 400 }
    );
  }

  try {
    const allFiles: DriveApiFile[] = [];
    let pageToken: string | undefined;

    do {
      const params = new URLSearchParams({
        q: `'${folderId}' in parents and trashed=false`,
        fields:
          "nextPageToken,files(id,name,mimeType,thumbnailLink,webContentLink,createdTime,imageMediaMetadata)",
        orderBy: "createdTime desc",
        pageSize: "100",
        key: apiKey,
      });

      if (pageToken) {
        params.set("pageToken", pageToken);
      }

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        {
          next: { revalidate: 300 },
        }
      );

      const data = (await response.json()) as DriveApiResponse;

      if (!response.ok || data.error) {
        return NextResponse.json(
          {
            error:
              data.error?.message ||
              "Não foi possível consultar a pasta no Google Drive.",
          },
          { status: response.status || 502 }
        );
      }

      if (data.files?.length) {
        allFiles.push(...data.files);
      }

      pageToken = data.nextPageToken;
    } while (pageToken);

    const folders: DriveFolderItem[] = allFiles
      .filter((file) => file.mimeType === "application/vnd.google-apps.folder")
      .map((file) => ({
        id: file.id,
        name: file.name,
        createdTime: file.createdTime,
      }));

    const items: DriveMediaItem[] = allFiles
      .filter(
        (file) =>
          file.mimeType.startsWith("image/") ||
          file.mimeType.startsWith("video/")
      )
      .map((file) => {
        const kind: "image" | "video" = file.mimeType.startsWith("video/")
          ? "video"
          : "image";

        return {
          id: file.id,
          name: file.name,
          mimeType: file.mimeType,
          kind,
          thumbnailUrl: upgradeThumbnail(file.thumbnailLink, file.id),
          fullUrl: `https://lh3.googleusercontent.com/d/${file.id}`,
          embedUrl: `https://drive.google.com/file/d/${file.id}/preview`,
          downloadUrl: `https://drive.google.com/uc?export=download&id=${file.id}`,
          createdTime: file.createdTime,
          width: file.imageMediaMetadata?.width,
          height: file.imageMediaMetadata?.height,
        };
      });

    const photosCount = items.filter((item) => item.kind === "image").length;
    const videosCount = items.filter((item) => item.kind === "video").length;

    return NextResponse.json({
      folderId,
      total: items.length,
      photosCount,
      videosCount,
      folders,
      items,
    });
  } catch (error) {
    console.error("Erro ao buscar arquivos do Google Drive:", error);
    return NextResponse.json(
      { error: "Erro interno ao conectar com a Google Drive API." },
      { status: 500 }
    );
  }
}
