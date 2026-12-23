import type { TastingInput } from '@vinono/shared';
import { useState, type FormEvent } from 'react';
import { errorMessage } from './api';
import { Button, ErrorMessage, Field, TextArea, TextInput } from './ui';

export interface TastingFormValues {
  date: string;
  bottles: string;
  guests: string;
  occasion: string;
  dishes: string;
  remarks: string;
}

export function TastingForm({
  wineId,
  initial,
  maxBottles,
  submitLabel,
  onSubmit,
}: {
  wineId: number | null;
  initial: TastingFormValues;
  /** Bottles that can be taken out; no limit when undefined. */
  maxBottles?: number;
  submitLabel: string;
  onSubmit: (input: TastingInput) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const bind = (key: keyof TastingFormValues) => ({
    name: key,
    value: form[key],
    onChange: (event: { target: { value: string } }) =>
      setForm({ ...form, [key]: event.target.value }),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ wineId, ...form, bottles: Number(form.bottles) });
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <TextInput type="date" required {...bind('date')} />
        </Field>
        <Field label="Nombre de bouteilles">
          <TextInput
            type="number"
            inputMode="numeric"
            min={1}
            max={maxBottles}
            required
            {...bind('bottles')}
          />
        </Field>
      </div>
      <p className="text-base text-stone-600">Les champs suivants sont facultatifs.</p>
      <Field label="Occasion">
        <TextInput {...bind('occasion')} />
      </Field>
      <Field label="Convives">
        <TextArea {...bind('guests')} />
      </Field>
      <Field label="Plats">
        <TextArea {...bind('dishes')} />
      </Field>
      <Field label="Remarques">
        <TextArea {...bind('remarks')} />
      </Field>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button type="submit" disabled={saving}>
        {saving ? 'Enregistrement…' : submitLabel}
      </Button>
    </form>
  );
}
