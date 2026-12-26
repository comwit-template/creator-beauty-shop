import type { ImageAsset } from "@/lib/image";

export function CreatorPhoto({
  image,
  alt = "",
}: {
  image?: ImageAsset;
  alt?: string;
}) {
  return image ? (
    <img
      className="mg-portrait"
      src={image.url}
      width={image.width}
      height={image.height}
      alt={alt}
      loading="lazy"
    />
  ) : (
    <span className="mg-portrait" aria-hidden="true" />
  );
}
