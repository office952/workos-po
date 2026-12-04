import type { CostEvidenceRowTransport } from "../api/types";
import {
  presentCostLedger,
  type CostRegistryFilterId,
} from "../presentation/costUsability";
import "../styles/surfaces/cost-ledger.css";

/**
 * The economic register, before the line list. Counts come only from the rows the server sent.
 * A missing cost is a gap, never a zero.
 */
export function CostLedgerBoard({
  rows,
  selected,
  onSelect,
}: {
  rows: readonly CostEvidenceRowTransport[];
  selected: CostRegistryFilterId;
  onSelect: (id: CostRegistryFilterId) => void;
}) {
  const accounts = presentCostLedger(rows);
  return (
    <section className="cost-ledger" aria-label="Registrul economic">
      <header className="cost-ledger__head">
        <h2>Ce este configurat</h2>
        <p>Alege categoria. Lista și căutarea de dedesubt urmează selecția. Editarea rămâne în dreapta.</p>
      </header>
      <div className="cost-ledger__accounts">
        {accounts.map((account) => (
          <button
            key={account.id}
            type="button"
            className="cost-ledger__account"
            aria-label={`${account.label}. ${account.total}. ${account.confirmed} confirmate, ${account.verify} de verificat, ${account.missing} lipsă.`}
            aria-pressed={selected === account.id}
            data-gap={account.missing > 0 ? "true" : undefined}
            onClick={() => onSelect(account.id)}
          >
            <span className="cost-ledger__name">{account.label}</span>
            <strong className="cost-ledger__total">{account.total}</strong>
            <span className="cost-ledger__split">
              <span>{account.confirmed} confirmate</span>
              <span>{account.verify} de verificat</span>
              <span>{account.missing} lipsă</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
