import type { Metadata } from "next";
import { CommercialHub } from "@/components/admin/commercial-hub";

export const metadata: Metadata = {
  title: "Comercial · Partners · Zyteron Admin",
  robots: { index: false, follow: false },
};

export default async function ComercialPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const query = await searchParams;
  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <CommercialHub initialTab={query?.tab} />
    </div>
  );
}
