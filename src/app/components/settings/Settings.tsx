import { useState, type SubmitEvent } from 'react';
import {
  Check,
  GalleryVerticalEnd,
  ListVideo,
  PanelRight,
  PictureInPicture2,
  Pipette,
  Shield,
  SlidersHorizontal,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Platform } from '~/app/components/Platform';
import { Dialog, SelectBox } from '~/app/components/ui';
import { accentStyle } from '~/composables/useTheme';
import { forget, initial, updateSettings, useQueue } from '~/store/queue';
import { notify } from '~/store/runtime';
import { providers, type Provider } from '~/types/media';
import { networkIds, networks, type Settings as Preferences } from '~/types/queue';
import { Channels } from './Channels';

const tabs = [
  { id: 'General', icon: SlidersHorizontal },
  { id: 'Queue', icon: ListVideo },
  { id: 'Moderation', icon: Shield },
] as const;

const standaloneSites = ['youtube', 'streamable'] as const;

const accentPresets = [
  ['Indigo', initial.settings.accent],
  ['Twitch purple', '#9146ff'],
  ['Blue', '#3984ff'],
  ['Teal', '#13bfa6'],
  ['Green', '#68c73d'],
  ['Orange', '#ff893a'],
  ['Rose', '#f15386'],
] as const;

type TabId = (typeof tabs)[number]['id'];
type Update = (patch: Partial<Preferences>) => void;

export function Settings({ close, limitOnly = false }: { close: () => void; limitOnly?: boolean }) {
  const [tab, setTab] = useState<TabId>('General');
  const [changes, setChanges] = useState<Partial<Preferences>>({});
  const [clearHistory, setClearHistory] = useState(false);

  const saved = useQueue((s) => s.settings);
  const historyCount = useQueue((s) => s.history.length);
  const draft = { ...saved, ...changes };

  const invalidPrefix = !draft.prefix || /\s/.test(draft.prefix);
  const invalidLimit = !Number.isInteger(draft.limit) || draft.limit < 0 || draft.limit > 999999;
  const invalid = invalidLimit || (!limitOnly && (invalidPrefix || !draft.enabled.length));

  const update: Update = (patch) => setChanges((prev) => ({ ...prev, ...patch }));

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalid) return;

    const patch: Partial<Preferences> = { ...changes };

    if (patch.ignored) {
      const seen = new Set<string>();
      patch.ignored = patch.ignored
        .map((line) => line.trim().replace(/^@/, ''))
        .filter((name) => {
          if (!name) return false;
          const lower = name.toLowerCase();
          if (seen.has(lower)) return false;
          seen.add(lower);
          return true;
        });
    }

    updateSettings(patch);

    if (clearHistory) {
      forget();
      notify('Settings saved and history cleared');
    } else {
      notify(limitOnly ? 'Queue limit updated' : 'Settings saved');
    }

    close();
  }

  return (
    <Dialog title={limitOnly ? 'Queue limit' : 'Settings'} close={close}>
      <form
        style={{ ...accentStyle(draft.accent, draft.theme), accentColor: draft.accent }}
        className={limitOnly ? 'settings compact' : 'settings'}
        onSubmit={save}
      >
        {limitOnly ? (
          <div className="settings-compact-body">
            <QueueLimitField limit={draft.limit} update={update} />
          </div>
        ) : (
          <>
            <div className="settings-tabs">
              <div className="segmented settings-nav" role="group" aria-label="Settings categories">
                {tabs.map(({ id, icon: Icon }) => (
                  <button
                    type="button"
                    key={id}
                    aria-pressed={tab === id}
                    onClick={() => setTab(id)}
                  >
                    <Icon size={15} aria-hidden />
                    {id}
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-page" key={tab}>
              {tab === 'General' && (
                <>
                  <section className="settings-card">
                    <Channels
                      channels={draft.channels}
                      icons={draft.icons}
                      update={(channels) => update({ channels })}
                    />
                  </section>

                  <section className="settings-card settings-stack">
                    <label className="preference">
                      <span>
                        Chat command prefix
                        {invalidPrefix ? (
                          <span role="alert">Prefix can’t be empty or contain spaces.</span>
                        ) : (
                          <small>
                            Example: <code>{draft.prefix}open</code> to open submissions
                          </small>
                        )}
                      </span>
                      <input
                        required
                        aria-label="Chat command prefix"
                        aria-invalid={invalidPrefix}
                        value={draft.prefix}
                        onChange={(e) => update({ prefix: e.target.value })}
                      />
                    </label>

                    <label className="preference switch">
                      <span>
                        Open submissions on startup
                        <small>Accept chat links automatically when you open Clip Queue.</small>
                      </span>
                      <input
                        type="checkbox"
                        role="switch"
                        checked={draft.initiallyOpen}
                        onChange={(e) => update({ initiallyOpen: e.target.checked })}
                      />
                    </label>
                  </section>

                  <section className="settings-card">
                    <AccentPicker value={draft.accent} change={(accent) => update({ accent })} />
                  </section>
                </>
              )}

              {tab === 'Queue' && <QueueTab draft={draft} update={update} />}

              {tab === 'Moderation' && (
                <>
                  <section className="settings-card">
                    <label className="field">
                      Blocked users
                      <small>
                        These users can’t add clips or use commands. Enter one username per line.
                      </small>
                      <textarea
                        rows={7}
                        spellCheck={false}
                        value={draft.ignored.join('\n')}
                        onChange={(e) => update({ ignored: e.target.value.split('\n') })}
                      />
                    </label>
                  </section>

                  <section className="settings-card">
                    <div className="preference clip-memory">
                      <div>
                        Watch history
                        <small>
                          {historyCount === 1 ? '1 clip' : `${historyCount} clips`} in history.
                          Clearing lets viewers submit past clips again.
                        </small>
                      </div>
                      <button
                        type="button"
                        className={clearHistory ? undefined : 'danger'}
                        disabled={!historyCount && !clearHistory}
                        onClick={() => setClearHistory(!clearHistory)}
                      >
                        {clearHistory ? <Undo2 size={16} /> : <Trash2 size={16} />}
                        {clearHistory ? 'Undo' : 'Clear history'}
                      </button>
                    </div>
                  </section>
                </>
              )}
            </div>
          </>
        )}

        <div className="row settings-actions">
          {clearHistory && <span role="status">Saving will clear history.</span>}
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={invalid}>
            Save
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function QueueTab({ draft, update }: { draft: Preferences; update: Update }) {
  const { enabled, icons } = draft;

  function toggle(id: Provider) {
    const checked = enabled.includes(id);

    return (
      <input
        type="checkbox"
        role="switch"
        aria-label={providers[id]}
        checked={checked}
        onChange={() =>
          update({ enabled: checked ? enabled.filter((p) => p !== id) : [...enabled, id] })
        }
      />
    );
  }

  return (
    <>
      <section className="settings-card">
        <div className="settings-pair">
          <div className="field">
            Layout
            <SelectBox<Preferences['layout']>
              label="Layout"
              items={[
                { value: 'classic', label: 'Classic', icon: <PanelRight /> },
                { value: 'spotlight', label: 'Spotlight', icon: <GalleryVerticalEnd /> },
                { value: 'fullscreen', label: 'Pop-out player', icon: <PictureInPicture2 /> },
              ]}
              value={draft.layout}
              onChange={(layout) => update({ layout })}
            />
          </div>

          <div className="field">
            Platform icons
            <SelectBox<Preferences['icons']>
              label="Platform icons"
              items={[
                { value: 'colored', label: 'Colored' },
                { value: 'grayscale', label: 'Grayscale' },
                { value: 'disabled', label: 'Off' },
              ]}
              value={draft.icons}
              onChange={(icons) => update({ icons })}
            />
          </div>
        </div>
      </section>

      <section className="settings-card">
        <div className="providers" role="group" aria-label="Allowed sites">
          <div className="field-heading">
            <b>Allowed sites</b>
            <small>Choose which platforms can be added to the queue.</small>
          </div>

          <div className="provider-list">
            {networkIds.map((platform) => (
              <div className="provider" key={platform}>
                <span>
                  <Platform name={platform} mode={icons} size={16} />
                  {networks[platform]}
                </span>
                <label className="switch">Clips {toggle(`${platform}-clip`)}</label>
                <label className="switch">VODs {toggle(`${platform}-vod`)}</label>
              </div>
            ))}

            {standaloneSites.map((id) => (
              <label className="provider switch" key={id}>
                <span>
                  <Platform name={id} mode={icons} size={16} />
                  {providers[id]}
                </span>
                {toggle(id)}
              </label>
            ))}
          </div>

          {!enabled.length && <span role="alert">Turn on at least one site.</span>}
        </div>
      </section>

      <section className="settings-card">
        <QueueLimitField limit={draft.limit} update={update} />
      </section>
    </>
  );
}

function QueueLimitField({ limit, update }: { limit: number; update: Update }) {
  return (
    <label className="field clip-limit">
      Queue limit
      <input
        type="number"
        min={0}
        max={999999}
        placeholder="No limit"
        value={limit || ''}
        onChange={(e) => update({ limit: Number(e.target.value) })}
      />
      <small>Counts watched and waiting clips. Skipping frees a spot.</small>
    </label>
  );
}

function AccentPicker({ value, change }: { value: string; change: (color: string) => void }) {
  return (
    <div className="accent-picker" role="radiogroup" aria-label="Accent color">
      <span>Accent color</span>
      <div className="swatches">
        {accentPresets.map(([label, color]) => (
          <label key={color} title={label}>
            <input
              type="radio"
              name="accent"
              aria-label={label}
              checked={value === color}
              style={{ backgroundColor: color }}
              onChange={() => change(color)}
            />
            {value === color && <Check size={15} strokeWidth={3} aria-hidden />}
          </label>
        ))}

        <label className="custom-color" title="Choose a custom color">
          <Pipette size={15} aria-hidden />
          {value.toUpperCase()}
          <input
            type="color"
            aria-label="Custom accent color"
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}
