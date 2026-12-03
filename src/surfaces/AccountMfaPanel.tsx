import { useState, type FormEvent } from "react";
import {
  beginOwnSecondFactor,
  confirmOwnSecondFactor,
  revokeOwnSecondFactor,
} from "../api/organizationAccess";
import { Button } from "../components/Button";
import { FieldFrame } from "../components/FieldFrame";
import { InlineAlert } from "../components/InlineAlert";

type Notice = { tone: "success" | "error"; title: string; text: string };

function readError(body: unknown): string {
  const code = body && typeof body === "object" && "error" in body ? String((body as { error: unknown }).error) : "";
  switch (code) {
    case "invalid_credentials":
      return "Parola nu este corectă.";
    case "mfa_invalid_code":
    case "mfa_code_reused":
      return "Codul nu este valabil. Așteaptă următorul cod din aplicație.";
    case "mfa_rate_limited":
      return "Prea multe încercări. Așteaptă și reîncearcă.";
    case "mfa_not_pending":
      return "Nu există o activare în curs. Începe din nou.";
    case "mfa_key_unavailable":
      return "Protecția secretului nu este disponibilă pe acest server.";
    default:
      return "Acțiunea nu a reușit. Reîncearcă.";
  }
}

/**
 * Optional second factor. A confirmed factor is a fact about this account.
 * The capability being available is not a claim that every account is protected.
 */
export function AccountMfaPanel({
  confirmed,
  onChanged,
}: {
  confirmed: boolean;
  onChanged: () => void;
}) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function start(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const result = await beginOwnSecondFactor(password);
    setBusy(false);
    if (!result.ok) {
      setNotice({ tone: "error", title: "Activarea nu a început", text: readError(result.body) });
      return;
    }
    const body = result.body as { secret?: unknown; otpauthUri?: unknown } | null;
    setSecret(typeof body?.secret === "string" ? body.secret : null);
    setOtpauthUri(typeof body?.otpauthUri === "string" ? body.otpauthUri : null);
    setPassword("");
    setRecoveryCodes(null);
  }

  async function confirm(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const result = await confirmOwnSecondFactor(code);
    setBusy(false);
    if (!result.ok) {
      setNotice({ tone: "error", title: "Factorul nu a fost confirmat", text: readError(result.body) });
      return;
    }
    const body = result.body as { recoveryCodes?: unknown } | null;
    const codes = Array.isArray(body?.recoveryCodes) ? body.recoveryCodes.filter((item): item is string => typeof item === "string") : [];
    setSecret(null);
    setOtpauthUri(null);
    setCode("");
    setRecoveryCodes(codes);
    onChanged();
  }

  function dismissCodes(): void {
    setRecoveryCodes(null);
  }

  async function revoke(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const result = await revokeOwnSecondFactor(password);
    setBusy(false);
    if (!result.ok) {
      setNotice({ tone: "error", title: "Factorul nu a fost revocat", text: readError(result.body) });
      return;
    }
    setPassword("");
    setRecoveryCodes(null);
    setNotice({
      tone: "success",
      title: "Factor revocat",
      text: "Intrarea folosește din nou doar emailul și parola. Celelalte sesiuni au fost închise.",
    });
    onChanged();
  }

  return (
    <section className="acct-section" aria-labelledby="acct-second-factor">
      <h2 id="acct-second-factor">Al doilea factor</h2>
      {confirmed ? (
        <p className="acct-hint" role="status">
          Acest cont cere un cod din aplicația de autentificare, sau un cod de recuperare, după parolă.
        </p>
      ) : (
        <p className="acct-hint">
          Al doilea factor este opțional. Fără el, intrarea rămâne email și parolă.
        </p>
      )}
      {notice ? (
        <InlineAlert tone={notice.tone} title={notice.title}>
          {notice.text}
        </InlineAlert>
      ) : null}
      {recoveryCodes ? (
        <div>
          <InlineAlert tone="pending" title="Salvează codurile de recuperare">
            Fiecare cod funcționează o singură dată. După ce închizi această listă, codurile nu mai sunt afișate.
          </InlineAlert>
          <ul className="acct-codes">
            {recoveryCodes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <Button type="button" variant="secondary" onClick={dismissCodes}>
            Am salvat codurile
          </Button>
        </div>
      ) : null}
      {!confirmed && !secret ? (
        <form className="acct-form" onSubmit={(event) => void start(event)}>
          <FieldFrame id="acct-mfa-password" label="Parola curentă" hint="Confirmă că ești tu înainte de activare.">
            <input
              id="acct-mfa-password"
              className="field__control"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </FieldFrame>
          <div>
            <Button type="submit" disabled={busy}>
              {busy ? "Se pregătește…" : "Activează al doilea factor"}
            </Button>
          </div>
        </form>
      ) : null}
      {!confirmed && secret ? (
        <form className="acct-form" onSubmit={(event) => void confirm(event)}>
          <p className="acct-hint">Adaugă contul în aplicația de autentificare, apoi introdu primul cod.</p>
          <p className="acct-secret" aria-label="Secret de configurare">{secret}</p>
          {otpauthUri ? (
            <p className="acct-hint">
              <a href={otpauthUri}>Deschide în aplicația de autentificare</a>
            </p>
          ) : null}
          <FieldFrame id="acct-mfa-code" label="Cod din aplicație">
            <input
              id="acct-mfa-code"
              className="field__control"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
            />
          </FieldFrame>
          <div>
            <Button type="submit" disabled={busy}>
              {busy ? "Se confirmă…" : "Confirmă factorul"}
            </Button>
          </div>
        </form>
      ) : null}
      {confirmed && !recoveryCodes ? (
        <form className="acct-form" onSubmit={(event) => void revoke(event)}>
          <FieldFrame id="acct-mfa-revoke" label="Parola curentă" hint="Revocarea închide celelalte sesiuni.">
            <input
              id="acct-mfa-revoke"
              className="field__control"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </FieldFrame>
          <div>
            <Button type="submit" variant="secondary" disabled={busy}>
              {busy ? "Se revocă…" : "Revocă factorul"}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
