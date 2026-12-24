import { logActions, logEntityTypes, type Log, type LogPage, type LogQuery } from '@vinono/shared';
import { useState } from 'react';
import { Link } from 'wouter';
import { urls } from '../api';
import { formatDateTime, wineTitle } from '../format';
import { actionLabels, entityLabels, logLines, logTitle } from '../logText';
import { Button, ErrorMessage, Loading, PageTitle, Select } from '../ui';
import { useData } from '../useData';

const firstPage: LogQuery = { page: 1, order: 'desc' };

export function LogsPage() {
  const [query, setQuery] = useState(firstPage);
  const { data, error } = useData<LogPage>(urls.logs(query));

  // Changing a filter goes back to the first page.
  const change = (next: Partial<LogQuery>) => setQuery({ ...query, page: 1, ...next });
  const goTo = (page: number) => {
    change({ page });
    window.scrollTo(0, 0);
  };

  return (
    <>
      <PageTitle back="/reglages">Historique</PageTitle>
      <div className="grid gap-3 sm:grid-cols-3">
        <Select
          aria-label="Concerne"
          value={query.entityType ?? ''}
          onChange={(e) =>
            change({ entityType: logEntityTypes.find((type) => type === e.target.value) })
          }
        >
          <option value="">Tout</option>
          {logEntityTypes.map((type) => (
            <option key={type} value={type}>
              {entityLabels[type]}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Action"
          value={query.action ?? ''}
          onChange={(e) => change({ action: logActions.find((a) => a === e.target.value) })}
        >
          <option value="">Toutes les actions</option>
          {logActions.map((action) => (
            <option key={action} value={action}>
              {actionLabels[action]}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Trier par"
          value={query.order}
          onChange={(e) => change({ order: e.target.value === 'asc' ? 'asc' : 'desc' })}
        >
          <option value="desc">Récent d’abord</option>
          <option value="asc">Ancien d’abord</option>
        </Select>
      </div>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!data && !error && <Loading />}
      {data && (
        <>
          <ul className="flex flex-col gap-3">
            {data.logs.map((log) => (
              <li key={log.id}>
                <LogCard log={log} />
              </li>
            ))}
          </ul>
          {data.total === 0 && <p className="text-lg text-stone-600">Rien à afficher.</p>}
          {data.pageCount > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                disabled={query.page <= 1}
                onClick={() => goTo(query.page - 1)}
              >
                Précédent
              </Button>
              <span className="text-center text-lg">
                Page {query.page} sur {data.pageCount}
              </span>
              <Button
                variant="secondary"
                disabled={query.page >= data.pageCount}
                onClick={() => goTo(query.page + 1)}
              >
                Suivant
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

function LogCard({ log }: { log: Log }) {
  const name = log.name && wineTitle({ name: log.name, vintage: log.vintage });
  const linked = log.entityType === 'wine' && log.action !== 'delete' && log.entityId !== null;
  return (
    <article className="flex flex-col gap-1 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold text-wine-800">{logTitle(log)}</h2>
        <time dateTime={log.createdAt} className="text-base text-stone-500">
          {formatDateTime(log.createdAt)}
        </time>
      </div>
      {name &&
        (linked ? (
          <Link href={`/vins/${log.entityId}`} className="self-start text-lg underline">
            {name}
          </Link>
        ) : (
          <p className="text-lg">{name}</p>
        ))}
      {logLines(log).map((line) => (
        <p key={line} className="text-base wrap-anywhere text-stone-700">
          {line}
        </p>
      ))}
    </article>
  );
}
