import { Signature } from "@/components/signature";

type LogoMarkProps = {
  alt: string;
};

export function LogoMark({ alt }: LogoMarkProps) {
  return (
    <div
      role="img"
      aria-label={alt}
      data-logo-mark
      className="relative block h-16 w-[150px] shrink-0"
    >
      <span data-word="" className="block text-[#171717] dark:text-[#e8e8e8]">
        <Signature className="block h-16 w-[150px]" />
      </span>
    </div>
  );
}
