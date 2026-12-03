import { useState } from "react";
import { asRecord, asString } from "../adapters/record";
import { getJson, postJson, TransportError, readTransportErrorCode } from "../api/http";
import { Button } from "../components/Button";
import { InlineAlert } from "../components/InlineAlert";
import { invalidateResources } from "../data/resourceCache";
import { useResource } from "../data/useResource";
import "../styles/surfaces/platform-admin.css";

type OrganizationRow = {
  organizationId: string;
  displayName: string;
  status: string;
  provisionOwnerEmail: string | null;
  provisionFailureCode: string | null;
};

type EventRow = {
  eventId: string;
  action: string;
  result: string;
  createdAt: string;
};

export function PlatformAdminPage() {
  const directory = useResource("platform-organizations", loadPlatformDirectory);
  const [displayName, setDisplayName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resumeId, setResumeId] = useState<string | null>(null);

  const organizations = directory.data?.organizations ?? [];
  const events = directory.data?.events ?? [];
  const resuming = organizations.find((organization) => organization.organizationId === resumeId && canResumeOrganization(organization.status)) ?? null;

  async function createOrganization() {
    if (pending || !confirm || !displayName.trim() || !ownerEmail.trim() || !ownerPassword) {
      return;
    }
    setPending(true);
    setMessage(null);
    setError(null);
    try {
      const body = asRecord(await postJson("/api/platform/organizations", {
        displayName: displayName.trim(),
        ownerEmail: ownerEmail.trim(),
        ownerPassword,
        confirm: true,
      }));
      const organization = asRecord(body?.organization);
      const name = asString(organization?.displayName) ?? "Organizația";
      setMessage(body?.alreadyActive === true ? `${name} era deja activă. Nu a fost creată a doua oară.` : `${name} a fost creată. Proprietarul se poate autentifica în organizația lui.`);
      setOwnerPassword("");
      setConfirm(false);
      setResumeId(null);
      invalidateResources("platform-organizations");
    } catch (caught) {
      setError(provisionError(caught));
      invalidateResources("platform-organizations");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="plat" aria-labelledby="platform-title">
      <header className="plat-head">
        <p className="plat-kicker">Platformă</p>
        <h1 id="platform-title">Organizații</h1>
        <p className="plat-lead">Vezi organizațiile provisionate și pe proprietarul fiecăreia. Crearea uneia noi este o acțiune separată. Prețurile, costurile, ofertele și lucrările rămân în organizație.</p>
      </header>
      {directory.status === "error" ? <div className="plat-note"><InlineAlert tone="error" title="Lista nu a putut fi citită">Reîncearcă. Organizațiile deja create rămân neschimbate.</InlineAlert></div> : null}
      <div className="plat-stage">
        <section className="plat-directory" aria-labelledby="platform-orgs">
          <div className="plat-section-head">
            <h2 id="platform-orgs">Organizații provisionate</h2>
            <span className="plat-count">{organizations.length}</span>
          </div>
          {organizations.length === 0 ? (
            <div className="plat-empty">
              <strong>Nicio organizație încă</strong>
              <p>Creează prima din panoul alăturat. Stabilești denumirea și primul proprietar. Până atunci jurnalul rămâne gol.</p>
            </div>
          ) : (
            <ul>
              {organizations.map((organization) => (
                <li key={organization.organizationId} className="plat-org">
                  <span className="plat-mark" aria-hidden="true">{initials(organization.displayName)}</span>
                  <div>
                    <h3>{organization.displayName}</h3>
                    <p>{organization.provisionOwnerEmail ? `Proprietar · ${organization.provisionOwnerEmail}` : "Proprietar nestabilit"}</p>
                    {organization.status !== "ACTIVE" ? <p>Configurarea inițială nu este încheiată.</p> : null}
                    {canResumeOrganization(organization.status) ? (
                      <button type="button" className="plat-resume" onClick={() => beginResume(organization)}>
                        Reia
                      </button>
                    ) : null}
                  </div>
                  <span className="plat-status" data-status={organization.status}>{organizationStatusLabel(organization.status)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside className="plat-create" aria-labelledby="platform-create">
          <h2 id="platform-create">{resuming ? "Reluare" : "Organizație nouă"}</h2>
          <p>
            {resuming
              ? "Aceeași denumire și același proprietar continuă organizația rămasă incompletă. Nu se creează a doua."
              : "O acțiune deliberată. Același nume și același proprietar nu creează o a doua organizație."}
          </p>
          {message ? <div className="plat-note"><InlineAlert tone="success" title="Rezultat">{message}</InlineAlert></div> : null}
          {error ? <div className="plat-note"><InlineAlert tone="error" title="Provisionarea nu s-a încheiat">{error}</InlineAlert></div> : null}
          <form
            className="plat-form"
            onSubmit={(event) => {
              event.preventDefault();
              void createOrganization();
            }}
          >
            <label className="plat-field">
              <span>Denumire</span>
              <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} required autoComplete="organization" />
            </label>
            <label className="plat-field">
              <span>Emailul primului proprietar</span>
              <input type="email" value={ownerEmail} onChange={(event) => setOwnerEmail(event.target.value)} required autoComplete="off" />
            </label>
            <label className="plat-field">
              <span>Parola inițială</span>
              <input type="password" value={ownerPassword} onChange={(event) => setOwnerPassword(event.target.value)} required autoComplete="new-password" />
            </label>
            <label className="plat-confirm">
              <input type="checkbox" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
              <span>
                {resuming
                  ? "Confirm că reiau configurarea acestei organizații, fără să creez alta."
                  : "Confirm că aceasta este o organizație nouă, nu o companie deja existentă."}
              </span>
            </label>
            <Button type="submit" disabled={pending || !confirm}>{resuming ? "Reia configurarea" : "Creează organizația"}</Button>
            {resuming ? (
              <button type="button" className="plat-resume" onClick={cancelResume}>
                Anulează reluarea
              </button>
            ) : null}
          </form>
        </aside>
      </div>
      <section className="plat-journal" aria-labelledby="platform-journal">
        <div className="plat-section-head">
          <h2 id="platform-journal">Activitate administrativă</h2>
        </div>
        {events.length === 0 ? (
          <div className="plat-empty">
            <strong>Nicio acțiune înregistrată</strong>
            <p>Jurnalul se completează când provisionarea reușește, se reia sau este refuzată.</p>
          </div>
        ) : (
          <ol>
            {events.map((event) => (
              <li key={event.eventId} className="plat-event">
                <span className="plat-event__dot" aria-hidden="true" />
                <div>
                  <p>{eventResultLabel(event.result)}</p>
                  <time dateTime={event.createdAt}>{formatWhen(event.createdAt)}</time>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );

  function beginResume(organization: OrganizationRow) {
    setResumeId(organization.organizationId);
    setDisplayName(organization.displayName);
    setOwnerEmail(organization.provisionOwnerEmail ?? "");
    setOwnerPassword("");
    setConfirm(false);
    setMessage(null);
    setError(null);
  }

  function cancelResume() {
    setResumeId(null);
    setDisplayName("");
    setOwnerEmail("");
    setOwnerPassword("");
    setConfirm(false);
    setError(null);
  }
}

async function loadPlatformDirectory(): Promise<{ organizations: OrganizationRow[]; events: EventRow[] }> {
  const [orgs, history] = await Promise.all([
    getJson("/api/platform/organizations"),
    getJson("/api/platform/events"),
  ]);
  return { organizations: readOrganizations(orgs), events: readEvents(history) };
}

function readOrganizations(payload: unknown): OrganizationRow[] {
  const rows = asRecord(payload)?.organizations;
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows.flatMap((item) => {
    const record = asRecord(item);
    const organizationId = asString(record?.organizationId);
    const displayName = asString(record?.displayName);
    const status = asString(record?.status);
    if (!organizationId || !displayName || !status) {
      return [];
    }
    return [{
      organizationId,
      displayName,
      status,
      provisionOwnerEmail: asString(record?.provisionOwnerEmail),
      provisionFailureCode: asString(record?.provisionFailureCode),
    }];
  });
}

function readEvents(payload: unknown): EventRow[] {
  const rows = asRecord(payload)?.events;
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows.flatMap((item) => {
    const record = asRecord(item);
    const eventId = asString(record?.eventId);
    const result = asString(record?.result);
    const createdAt = asString(record?.createdAt);
    if (!eventId || !result || !createdAt) {
      return [];
    }
    return [{ eventId, action: asString(record?.action) ?? "", result, createdAt }];
  });
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  return letters.toLocaleUpperCase("ro") || "•";
}

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Moment necunoscut";
  }
  return new Intl.DateTimeFormat("ro-RO", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function canResumeOrganization(status: string): boolean {
  return status === "PROVISIONING" || status === "FAILED_RETRYABLE";
}

function organizationStatusLabel(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "Activă";
    case "PROVISIONING":
      return "În curs";
    case "FAILED_RETRYABLE":
      return "Incompletă, poate fi reluată";
    case "DISABLED":
      return "Oprită";
    default:
      return "Stare necunoscută";
  }
}

function eventResultLabel(result: string): string {
  switch (result) {
    case "provisioned":
      return "Organizație creată";
    case "already_active":
      return "Organizația exista deja";
    case "resumed":
      return "Provisionare reluată";
    case "failed":
      return "Provisionare eșuată";
    case "refused":
      return "Acțiune refuzată";
    case "conflict":
      return "Conflict de identitate";
    default:
      return "Acțiune înregistrată";
  }
}

function provisionError(error: unknown): string {
  if (!(error instanceof TransportError)) {
    return "Provisionarea nu a putut fi încheiată. Organizația nu a fost marcată ca finalizată.";
  }
  switch (readTransportErrorCode(error.body)) {
    case "organization_identity_conflict":
      return "Există deja o organizație cu acest nume și un alt proprietar. Nu a fost creată una nouă.";
    case "operator_cannot_own_organization":
      return "Contul de administrare a platformei nu poate fi proprietarul organizației.";
    case "production_refused":
      return "Provisionarea din aplicație este oprită în mediul de producție.";
    default:
      return "Provisionarea nu a putut fi încheiată. Poți relua aceeași organizație, fără să o creezi a doua oară.";
  }
}
