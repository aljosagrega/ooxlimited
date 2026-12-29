import Image, { type ImageProps } from "next/image";
import { studioImage } from "@/lib/studioContent";
import Artwork from "./Artwork";

type Props = Omit<ImageProps, "src" | "unoptimized"> & { src: string; thumbnail?: boolean };

export default function StudioImage({ src, thumbnail, alt, ...props }: Props) {
  const local = studioImage(src);
  // Admin uploads arrive after deployment, so let Next resize them on demand.
  if (thumbnail && /^\/arcade\/studio\/(team-|post-)\S+\.webp$/.test(local)) {
    return <Artwork src={local} alt={alt} {...props} />;
  }
  return <Image src={local} alt={alt} unoptimized={!local.startsWith("/media/uploads/")} {...props} />;
}
