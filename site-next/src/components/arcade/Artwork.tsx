import Image, { type ImageProps } from "next/image";

// Only use for WebP artwork prepared by scripts/build-image-variants.mjs.
export function artworkSrc(src: string, mobile = false) {
  return src.replace("/arcade/", "/arcade/optimized/").replace(/\.webp$/, mobile ? "-mobile.avif" : ".avif");
}

type Props = Omit<ImageProps, "src" | "unoptimized"> & { src: string; mobile?: boolean };

export default function Artwork({ src, alt, mobile, ...props }: Props) {
  return (
    <picture className="artwork">
      {mobile && <source type="image/avif" media="(max-width: 820px)" srcSet={artworkSrc(src, true)} />}
      <source type="image/avif" srcSet={artworkSrc(src)} />
      <Image {...props} alt={alt} src={src} unoptimized />
    </picture>
  );
}
