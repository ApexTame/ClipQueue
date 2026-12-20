import { Check, TriangleAlert, X } from 'lucide-react';
import { IconButton } from '~/app/components/ui';
import { dismiss, useToasts } from '~/store/runtime';

export function Toasts() {
  const items = useToasts();
  return (
    <div className="toasts">
      {items.map(({ id, key, message, kind }) => (
        <div
          key={id}
          className="toast"
          data-kind={kind}
          onAnimationEnd={(event) => {
            if (event.animationName === 'toast-out') dismiss(key);
          }}
        >
          {kind === 'success' ? (
            <Check aria-hidden size={17} />
          ) : (
            <TriangleAlert aria-hidden size={17} />
          )}
          <span role={kind === 'success' ? 'status' : 'alert'}>{message}</span>
          <IconButton label="Dismiss notification" onClick={() => dismiss(key)}>
            <X />
          </IconButton>
        </div>
      ))}
    </div>
  );
}
