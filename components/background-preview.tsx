"use client";

import { useState } from "react";
import { Background } from "@/components/background";
import type { Shot } from "@/lib/backgrounds";

/** Outside production: the shot of the week, with buttons to try the others. */
export function BackgroundPreview({ shots, initialId }: { shots: Shot[]; initialId: string }) {
  const [id, setId] = useState(initialId);
  const shot = shots.find((candidate) => candidate.id === id) ?? shots[0];

  return (
    <>
      <Background key={shot.id} shot={shot} />
      <nav className="background-preview" aria-label="Aperçu des fonds">
        {shots.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            aria-pressed={candidate.id === shot.id}
            onClick={() => setId(candidate.id)}
          >
            {candidate.kind === "video" ? "Vidéo" : "Photo"}{" "}
            {candidate.width > candidate.height ? "paysage" : "portrait"}
          </button>
        ))}
      </nav>
    </>
  );
}
