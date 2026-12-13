import { Suspense } from "react";
import GalleryClient from "@/components/GalleryClient";

interface HomePageProps {
  searchParams: Promise<{ folder?: string }>;
}

function getDefaultFolderId(): string {
  return (
    process.env.GOOGLE_DRIVE_FOLDER_ID ??
    process.env.NEXT_PUBLIC_DEFAULT_FOLDER_ID ??
    ""
  );
}

async function GalleryWithParams({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const initialFolderId = params.folder ?? getDefaultFolderId();

  return <GalleryClient initialFolderId={initialFolderId} />;
}

export default function HomePage({ searchParams }: HomePageProps) {
  const defaultFolderId = getDefaultFolderId();

  return (
    <Suspense fallback={<GalleryClient initialFolderId={defaultFolderId} />}>
      <GalleryWithParams searchParams={searchParams} />
    </Suspense>
  );
}
