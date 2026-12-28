import { env } from "@/lib/env";

/** Email when SUPPORT_EMAIL is set to a working inbox, otherwise the public issue tracker. */
export function SupportLink({ className, label }: { className?: string; label?: string }) {
  return env.SUPPORT_EMAIL
    ? <a href={`mailto:${env.SUPPORT_EMAIL}`} className={className}>{label ?? env.SUPPORT_EMAIL}</a>
    : <a href="https://github.com/Arcanum703/truemargin/issues" target="_blank" rel="noopener noreferrer" className={className}>{label ?? "github.com/Arcanum703/truemargin/issues"}</a>;
}
