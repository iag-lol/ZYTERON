import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export const PORTAL_CLIENTES_URL = "/portal-clientes";

type PortalAccessLinkProps = {
  className?: string;
  size?: "sm" | "md";
  label?: string;
  onClick?: () => void;
};

export function PortalAccessLink({
  className,
  size = "md",
  label = "Portal clientes",
  onClick,
}: PortalAccessLinkProps) {
  return (
    <Link
      href={PORTAL_CLIENTES_URL}
      onClick={onClick}
      className={cn(
        "press relative inline-flex items-center rounded-lg border font-semibold",
        "border-slate-900 bg-slate-900 text-white hover:border-slate-700 hover:bg-slate-800",
        size === "sm" ? "gap-1.5 px-3 py-1.5 text-xs" : "gap-2 px-3.5 py-2 text-sm",
        className,
      )}
    >
      <ShieldCheck
        className={cn("relative shrink-0 text-blue-200", size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")}
      />
      <span className="relative whitespace-nowrap">{label}</span>
    </Link>
  );
}
