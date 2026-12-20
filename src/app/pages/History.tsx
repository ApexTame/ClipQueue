import { useState } from 'react';
import { History as HistoryIcon, Trash2 } from 'lucide-react';
import { ClipCard } from '~/app/components/queue/ClipCard';
import { forget, useQueue } from '~/store/queue';
import { notify } from '~/store/runtime';

export function History() {
  const history = useQueue((s) => s.history);
  const [index, setIndex] = useState(1);
  const pages = Math.ceil(history.length / 24);
  const page = Math.min(index, pages);

  return (
    <main className="history">
      <div className="row spread wrap">
        <h1>
          History <span>{history.length}</span>
        </h1>
        {pages > 0 && (
          <div className="row wrap">
            {pages > 1 && (
              <div className="row">
                <button type="button" disabled={page === 1} onClick={() => setIndex(page - 1)}>
                  Previous
                </button>
                <span className="page-count">
                  {page} / {pages}
                </span>
                <button type="button" disabled={page === pages} onClick={() => setIndex(page + 1)}>
                  Next
                </button>
              </div>
            )}
            <button
              type="button"
              className="danger"
              onClick={() => {
                forget();
                notify('History cleared');
              }}
            >
              <Trash2 size={15} />
              Clear history
            </button>
          </div>
        )}
      </div>
      {pages ? (
        <div className="clips">
          {history.slice((page - 1) * 24, page * 24).map((clip) => (
            <ClipCard clip={clip} key={clip.key} history />
          ))}
        </div>
      ) : (
        <div className="history-empty">
          <HistoryIcon size={30} />
          <b>No clips watched yet</b>
          <p>Clips you play or remove will show up here.</p>
        </div>
      )}
    </main>
  );
}
