import { Suspense } from "react";
import GalleryClient from "@/components/GalleryClient";

interface HomePageProps {
  searchParams: Promise<{ folder?: string }>;
}

async function GalleryWithParams({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const initialFolderId =
    params.folder ?? process.env.NEXT_PUBLIC_DEFAULT_FOLDER_ID ?? "";

  return <GalleryClient initialFolderId={initialFolderId} />;
}

export default function HomePage({ searchParams }: HomePageProps) {
  const defaultFolderId = process.env.NEXT_PUBLIC_DEFAULT_FOLDER_ID ?? "";

  return (
    <Suspense fallback={<GalleryClient initialFolderId={defaultFolderId} />}>
      <GalleryWithParams searchParams={searchParams} />
    </Suspense>
  );
}
