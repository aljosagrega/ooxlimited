"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function Dialog({
  children,
  close,
  className = "",
}: {
  className?: string;
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={`popup ${className}`}
      ref={ref}
      aria-labelledby="popup-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="popup-content">
        <button className="round close" aria-label="Close" onClick={close}>
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
