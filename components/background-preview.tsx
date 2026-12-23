"use client";

import { useState } from "react";
import { Background } from "@/components/background";
import type { Shot } from "@/lib/backgrounds";

/** Outside production: the shot of the week, with buttons to try the others. */
export function BackgroundPreview({ shots, initialId }: { shots: Shot[]; initialId: string }) {
  const [id, setId] = useState(initialId);
  const [style, setStyle] = useState<"letters" | "panel">("letters");
  const shot = shots.find((candidate) => candidate.id === id) ?? shots[0];

  return (
    <>
      <Background key={shot.id} shot={shot} />
      <div className="background-preview background-preview--style" role="group" aria-label="Style du texte">
        {(["letters", "panel"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === style}
            onClick={() => {
              setStyle(option);
              document.querySelector<HTMLElement>("[data-photo]")!.dataset.photo = option;
              // Makes the text adapt again.
              window.dispatchEvent(new Event("resize"));
            }}
          >
            {option === "letters" ? "Lettres en verre" : "Plaque de verre"}
          </button>
        ))}
      </div>
      <nav className="background-preview" aria-label="Aperçu des fonds">
        {shots.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            aria-pressed={candidate.id === shot.id}
            onClick={() => setId(candidate.id)}
          >
            {candidate.id.replaceAll("-", " ")}
          </button>
        ))}
      </nav>
    </>
  );
}
