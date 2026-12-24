import type { Cellar } from '@vinono/shared';
import { useState, type FormEvent } from 'react';
import { api, errorMessage } from './api';
import { plural } from './format';
import { Button, ErrorMessage, Field, Section, Select, TextInput } from './ui';
import { CELLAR_CHOICE_KEY } from './useData';

type Editing = { type: 'add' } | { type: 'rename' | 'delete'; id: number };

/** Default cellar, and the list of cellars to add, rename or delete. */
export function CellarSettings({
  initialCellars,
  initialDefault,
}: {
  initialCellars: Cellar[];
  initialDefault: number | null;
}) {
  const [cellars, setCellars] = useState(initialCellars);
  const [defaultCellarId, setDefaultCellarId] = useState(initialDefault);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();

  function edit(next: Editing | null) {
    setEditing(next);
    setMessage(undefined);
    setError(undefined);
  }

  /** Runs a change, then reloads: renaming or deleting can also change the default cellar. */
  async function save(change: () => Promise<unknown>, success: string) {
    setSaving(true);
    setMessage(undefined);
    setError(undefined);
    try {
      await change();
      // The list goes back to the default cellar.
      sessionStorage.removeItem(CELLAR_CHOICE_KEY);
      setEditing(null);
      const [nextCellars, settings] = await Promise.all([api.getCellars(), api.getSettings()]);
      setCellars(nextCellars);
      setDefaultCellarId(settings.defaultCellarId);
      setMessage(success);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section title="Mes caves">
      <Field label="Cave par défaut" hint="La cave affichée à l’ouverture de Vinono.">
        <Select
          value={defaultCellarId ?? ''}
          disabled={saving}
          onChange={(event) => {
            const next = event.target.value ? Number(event.target.value) : null;
            void save(() => api.updateSettings({ defaultCellarId: next }), 'Enregistré');
          }}
        >
          <option value="">Toutes les caves</option>
          {cellars.map((cellar) => (
            <option key={cellar.id} value={cellar.id}>
              {cellar.name}
            </option>
          ))}
        </Select>
      </Field>

      <ul className="flex flex-col divide-y divide-stone-200 border-y border-stone-200">
        {cellars.map((cellar) => (
          <li key={cellar.id} className="flex flex-col gap-3 py-4">
            {editing?.type === 'rename' && editing.id === cellar.id ? (
              <NameForm
                label="Nouveau nom de la cave"
                initial={cellar.name}
                saving={saving}
                onCancel={() => edit(null)}
                onSubmit={(name) =>
                  void save(() => api.renameCellar(cellar.id, { name }), 'Cave modifiée')
                }
              />
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-lg font-semibold wrap-anywhere">{cellar.name}</p>
                  <p className="text-base text-stone-600">{plural(cellar.bottles, 'bouteille')}</p>
                </div>
                <div className="grid shrink-0 grid-cols-2 gap-3">
                  <Button
                    variant="secondary"
                    disabled={saving}
                    aria-label={`Modifier ${cellar.name}`}
                    onClick={() => edit({ type: 'rename', id: cellar.id })}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant="danger"
                    disabled={saving}
                    aria-label={`Supprimer ${cellar.name}`}
                    onClick={() => edit({ type: 'delete', id: cellar.id })}
                  >
                    Supprimer
                  </Button>
                </div>
              </div>
            )}
            {editing?.type === 'delete' && editing.id === cellar.id && (
              <DeleteForm
                cellar={cellar}
                others={cellars.filter((other) => other.id !== cellar.id)}
                saving={saving}
                onCancel={() => edit(null)}
                onSubmit={(moveTo) =>
                  void save(() => api.deleteCellar(cellar.id, moveTo), 'Cave supprimée')
                }
              />
            )}
          </li>
        ))}
      </ul>

      {editing?.type === 'add' ? (
        <NameForm
          label="Nom de la nouvelle cave"
          initial=""
          saving={saving}
          onCancel={() => edit(null)}
          onSubmit={(name) => void save(() => api.createCellar({ name }), 'Cave ajoutée')}
        />
      ) : (
        <Button variant="secondary" disabled={saving} onClick={() => edit({ type: 'add' })}>
          Ajouter une cave
        </Button>
      )}

      <p role="status" className="text-lg font-medium text-green-800 empty:hidden">
        {message}
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </Section>
  );
}

function NameForm({
  label,
  initial,
  saving,
  onCancel,
  onSubmit,
}: {
  label: string;
  initial: string;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (name: string) => void;
}) {
  const [name, setName] = useState(initial);
  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit(name);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label={label}>
        <TextInput
          required
          autoFocus
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={saving} onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" disabled={saving}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

function DeleteForm({
  cellar,
  others,
  saving,
  onCancel,
  onSubmit,
}: {
  cellar: Cellar;
  others: Cellar[];
  saving: boolean;
  onCancel: () => void;
  onSubmit: (moveTo?: number) => void;
}) {
  const [moveTo, setMoveTo] = useState('');
  const mustMove = cellar.wines > 0;
  const blocked = mustMove && others.length === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit(moveTo ? Number(moveTo) : undefined);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl bg-red-50 p-4">
      {blocked && (
        <p className="text-lg">
          Cette cave contient des vins. Ajoutez d’abord une autre cave pour pouvoir les y déplacer.
        </p>
      )}
      {!mustMove && <p className="text-lg">Cette cave est vide. La supprimer ?</p>}
      {mustMove && !blocked && (
        <Field
          label="Dans quelle cave déplacer ses vins ?"
          hint={`${plural(cellar.wines, 'vin')}, en comptant ceux qui sont terminés. Leurs casiers et étagères ne changent pas.`}
        >
          <Select required value={moveTo} onChange={(event) => setMoveTo(event.target.value)}>
            <option value="">Choisir une cave…</option>
            {others.map((other) => (
              <option key={other.id} value={other.id}>
                {other.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Button variant="secondary" disabled={saving} onClick={onCancel}>
          Annuler
        </Button>
        {!blocked && (
          <Button type="submit" variant="danger" disabled={saving || (mustMove && !moveTo)}>
            {mustMove ? 'Déplacer et supprimer' : 'Supprimer la cave'}
          </Button>
        )}
      </div>
    </form>
  );
}
