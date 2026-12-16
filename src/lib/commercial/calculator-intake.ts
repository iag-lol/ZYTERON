import { OFFER_CONDITIONS } from "@/config/commercial-offer";
import { calculatorAnswers, calculatorEstimate, decodeSelection } from "./calculator";

// Solo se aceptan referencias al catálogo. Reconstruir los precios en el servidor.
export function prepareQuote(raw: unknown) {
  if (!raw || typeof raw !== "object" || !("calculator" in raw))
    return { input: raw, estimate: null };
  const selection = decodeSelection(raw.calculator);
  if (!selection) return null;
  const fields = raw as Record<string, unknown>;
  const result = calculatorEstimate(selection);
  const subtotal = result.needsDiscovery ? 0 : result.oneTimeTotal;
  const iva = Math.round(subtotal * OFFER_CONDITIONS.taxRate);
  return {
    input: {
      clientSubmissionId: fields.clientSubmissionId,
      contactName: fields.contactName,
      contactEmail: fields.contactEmail,
      contactWhatsapp: fields.contactWhatsapp,
      honeypot: fields.honeypot,
      projectComment: fields.projectComment,
      businessName: fields.contactName,
      projectType: result.quoteType,
      projectAnswers: calculatorAnswers(result),
      projectSummary: result.project.label,
      hasLogo: "no-se",
      hasContent: "no-se",
      hasDomain: "no-se",
      hasWebsite: "no-se",
      deadline: "no-claro",
      budgetRange: "no-claro",
      urgency: "medio",
    },
    estimate: {
      subtotal,
      iva,
      grandTotal: subtotal + iva,
      plan: result.project.label,
      price: result.price,
    },
  };
}
