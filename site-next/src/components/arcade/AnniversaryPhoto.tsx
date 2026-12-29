"use client";

import Image from "next/image";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";
import Dialog from "./Dialog";
import Artwork from "./Artwork";

const photo = {
  src: "/arcade/studio/anniversary-2026.webp",
  width: 1536,
  height: 1024,
};
const description = "The OOX Limited team gathered outdoors for the studio’s fifth anniversary in 2026";

export default function AnniversaryPhoto() {
  const [preview, setPreview] = useState("");
  const [zoomed, setZoomed] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);

  function toggleZoom() {
    setZoomed(!zoomed);
    // Start on the middle row of the group. The top of the full photo is sky.
    requestAnimationFrame(() => {
      const el = viewport.current;
      if (!el) return;
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) * 0.72;
      if (!zoomed) el.focus({ preventScroll: true });
    });
  }

  return (
    <>
      <figure className="wrap anniversary-photo">
        <button
          aria-label="Enlarge the fifth anniversary team photo"
          aria-haspopup="dialog"
          onClick={(event) => {
            setZoomed(false);
            // Reuse the decoded preview while the full-size photo downloads.
            setPreview(event.currentTarget.querySelector("img")?.currentSrc || photo.src);
          }}
        >
          <Artwork {...photo} mobile alt={description} />
          <span>
            OOX Limited · Five years together <Maximize2 size={19} />
          </span>
        </button>
      </figure>
      {preview && (
        <Dialog className="photo-dialog" close={() => setPreview("")}>
          <h2 id="popup-title" className="sr">
            Fifth anniversary team photo
          </h2>
          <button className="round zoom" onClick={toggleZoom} aria-label={zoomed ? "Zoom out" : "Zoom in"}>
            {zoomed ? <ZoomOut /> : <ZoomIn />}
          </button>
          <div
            ref={viewport}
            className={zoomed ? "photo-viewport zoomed" : "photo-viewport"}
            tabIndex={zoomed ? 0 : -1}
            role="region"
            aria-label="Team photo"
          >
            <Image
              {...photo}
              alt={description}
              unoptimized
              loading="eager"
              style={{ background: `url("${preview}") center / contain no-repeat` }}
            />
          </div>
        </Dialog>
      )}
    </>
  );
}
