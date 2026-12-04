import type { RequestDetailTransport } from "../../api/types";
import { clientHref, quoteHref } from "../../routing/appRoute";

/**
 * One commercial object across the request: client, request, product, offer, order.
 * Every step is a value the request already carries. An absent step stays absent.
 */
export function CommercialObject({ detail }: { detail: RequestDetailTransport }) {
  const current = detail.linkedOffers.find((offer) => !offer.superseded) ?? null;
  const product = current?.inscription?.trim() || current?.productLabel?.trim() || null;
  const offerHref = current && current.productCode
    ? quoteHref(current.productCode, current.quoteSnapshotId)
    : null;
  const others = detail.linkedOffers.filter((offer) => offer !== current && !offer.superseded).length;
  return (
    <section className="commercial-object" aria-label="Obiectul comercial">
      <div className="commercial-object__identity">
        <p className="commercial-object__kicker">Același obiect</p>
        <h2>{product ?? detail.title}</h2>
        {current?.stageLabel ? <p>{current.stageLabel}</p> : null}
        {others > 0 ? <p>{others === 1 ? "Încă o ofertă pe această cerere." : `Încă ${others} oferte pe această cerere.`}</p> : null}
      </div>
      <ol className="commercial-object__chain">
        <li>
          <span>Client</span>
          {detail.customerId && detail.customerDisplayName ? (
            <a href={clientHref(detail.customerId)}>{detail.customerDisplayName}</a>
          ) : (
            <strong>{detail.customerDisplayName ?? "Fără client"}</strong>
          )}
        </li>
        <li>
          <span>Cerere</span>
          <strong>{detail.reference ?? detail.title}</strong>
        </li>
        <li>
          <span>Produs</span>
          <strong>{product ?? "Încă neales"}</strong>
        </li>
        <li>
          <span>Ofertă</span>
          {offerHref && current ? (
            <a href={offerHref}>{current.reference ?? "Deschide oferta"}</a>
          ) : (
            <strong>Încă nu există</strong>
          )}
        </li>
        <li>
          <span>Comandă</span>
          <strong>{current?.orderSnapshotId ? "Înregistrată" : "Încă nu există"}</strong>
        </li>
      </ol>
    </section>
  );
}
