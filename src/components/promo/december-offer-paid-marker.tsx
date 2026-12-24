"use client";

import { useEffect } from "react";
import { DECEMBER_OFFER_PAID_KEY } from "./december-offer";

/**
 * Se muestra sólo en la página de pago aprobado de la oferta de diciembre:
 * recuerda en este navegador que ya compró, para que el anuncio no vuelva a molestar.
 */
export function DecemberOfferPaidMarker() {
  useEffect(() => {
    try {
      window.localStorage.setItem(DECEMBER_OFFER_PAID_KEY, "1");
    } catch {
      /* Sin almacenamiento: el anuncio simplemente seguirá apareciendo. */
    }
  }, []);
  return null;
}
