import type { ComponentProps, ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Select } from '@base-ui/react/select';
import { Check, ChevronDown, X } from 'lucide-react';

export function IconButton({
  label,
  className = '',
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      className={className ? 'icon ' + className : 'icon'}
      aria-label={label}
      title={label}
      {...props}
    />
  );
}

export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <BaseDialog.Root
      defaultOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="dialog-backdrop" />
        <BaseDialog.Viewport className="dialog-viewport">
          <BaseDialog.Popup className="dialog">
            <div className="dialog-header row spread">
              <BaseDialog.Title>{title}</BaseDialog.Title>
              <BaseDialog.Close className="icon" aria-label="Close" title="Close">
                <X />
              </BaseDialog.Close>
            </div>
            {children}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

interface SelectBoxProps<T extends string> {
  label: string;
  value: T;
  items: readonly { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}

export function SelectBox<T extends string>({ label, value, items, onChange }: SelectBoxProps<T>) {
  return (
    <Select.Root<T>
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <Select.Trigger className="select-trigger" aria-label={label}>
        {items.find((item) => item.value === value)?.icon}
        <Select.Value className="select-value" />
        <ChevronDown className="chevron" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          className="select-position"
          sideOffset={6}
          align="start"
          alignItemWithTrigger={false}
        >
          <Select.Popup className="dropdown">
            <Select.List>
              {items.map((item) => (
                <Select.Item key={item.value} value={item.value} className="dropdown-item">
                  {item.icon}
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator className="selected-check">
                    <Check size={16} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
