import { useEffect, useState } from 'react';
import { Link2, Plus } from 'lucide-react';
import { submit } from '~/store/queue';
import { notify } from '~/store/runtime';

export function AddLink({ onAdded }: { onAdded?: () => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<{ message: string } | null>(null);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(null), 2000);
    return () => window.clearTimeout(timer);
  }, [error]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const problem = submit(value);
        if (problem) {
          setError({ message: problem });
          return;
        }
        setValue('');
        setError(null);
        notify('Added to queue');
        onAdded?.();
      }}
    >
      <div className="add">
        <Link2 size={16} aria-hidden />
        <input
          value={value}
          aria-label="Clip or video link"
          aria-invalid={!!error}
          aria-describedby={error ? 'link-error' : undefined}
          placeholder="Paste a clip or video link"
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
        />
        <button type="submit" className="primary">
          <Plus size={16} />
          Add
        </button>
      </div>
      {error && (
        <p id="link-error" role="alert">
          {error.message}
        </p>
      )}
    </form>
  );
}
