import { generateZyteronOgImage, ogImageSize } from "@/lib/og-image";
import { formatRaffleClp, RAFFLE_ENTRY_PRICE } from "@/config/rifas-sorteos";
import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";

export const alt = "Desarrollo de páginas web para rifas, sorteos y stickers digitales — Zyteron";
export const size = ogImageSize;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return generateZyteronOgImage({
    title: "Páginas web para rifas y sorteos en Chile",
    subtitle: `Stickers digitales, carrito y panel propio${PUBLIC_PRICES_VISIBLE ? ` · desde ${formatRaffleClp(RAFFLE_ENTRY_PRICE)} + IVA` : ""} · 0% de comisión Zyteron`,
    tag: "RIFAS Y SORTEOS",
  });
}
