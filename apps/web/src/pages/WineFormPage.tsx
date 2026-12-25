import type { Cellar, Settings, WineInput, WineSuggestions } from '@vinono/shared';
import { useState, type FormEvent } from 'react';
import { useLocation, useParams } from 'wouter';
import { api, errorMessage, urls, type WineDetail } from '../api';
import { centsToInput, parseEuros, todayIso } from '../format';
import {
  Button,
  ErrorMessage,
  Field,
  Loading,
  PageTitle,
  Section,
  Select,
  TextArea,
  TextInput,
} from '../ui';
import { useData } from '../useData';

const textFields = [
  'name',
  'type',
  'appellation',
  'region',
  'country',
  'producerName',
  'purchasePlace',
  'rack',
  'shelf',
  'remarks',
] as const;
const numberFields = [
  'vintage',
  'bottlesBought',
  'bottlesDrunk',
  'drinkFrom',
  'drinkUntil',
] as const;

type FormValues = Record<
  | (typeof textFields)[number]
  | (typeof numberFields)[number]
  | 'cellarId'
  | 'purchaseDate'
  | 'purchasePrice'
  | 'value',
  string
>;

const emptyForm: FormValues = {
  name: '',
  type: '',
  appellation: '',
  region: '',
  country: 'France',
  producerName: '',
  purchasePlace: '',
  cellarId: '',
  rack: '',
  shelf: '',
  remarks: '',
  vintage: '',
  bottlesBought: '6',
  bottlesDrunk: '0',
  drinkFrom: '',
  drinkUntil: '',
  purchaseDate: '',
  purchasePrice: '',
  value: '',
};

function toForm(input: WineInput): FormValues {
  const form = { ...emptyForm };
  for (const key of textFields) form[key] = input[key] ?? '';
  for (const key of numberFields) form[key] = input[key] === null ? '' : String(input[key]);
  form.cellarId = input.cellarId === null ? '' : String(input.cellarId);
  form.purchaseDate = input.purchaseDate ?? '';
  form.purchasePrice = centsToInput(input.purchasePriceCents);
  form.value = centsToInput(input.valueCents);
  return form;
}

function toInput(form: FormValues): WineInput | string {
  const number = (value: string) => (value.trim() === '' ? null : Number(value));
  const purchasePriceCents = parseEuros(form.purchasePrice);
  const valueCents = parseEuros(form.value);
  if (Number.isNaN(purchasePriceCents) || Number.isNaN(valueCents)) {
    return 'Le prix doit être un montant, par exemple 12,50.';
  }
  return {
    name: form.name,
    type: form.type,
    appellation: form.appellation,
    region: form.region,
    country: form.country,
    producerName: form.producerName,
    purchasePlace: form.purchasePlace,
    cellarId: number(form.cellarId),
    rack: form.rack,
    shelf: form.shelf,
    remarks: form.remarks,
    vintage: number(form.vintage),
    bottlesBought: number(form.bottlesBought) ?? 0,
    bottlesDrunk: number(form.bottlesDrunk) ?? 0,
    drinkFrom: number(form.drinkFrom),
    drinkUntil: number(form.drinkUntil),
    purchaseDate: form.purchaseDate || null,
    purchasePriceCents,
    valueCents,
  };
}

export function WineFormPage() {
  const params = useParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const existing = useData<WineDetail>(id ? urls.wine(id) : null);
  const { data: suggestions } = useData<WineSuggestions>(urls.suggestions);

  const cellars = useData<Cellar[]>(urls.cellars);
  // New wines go to the default cellar unless changed.
  const settings = useData<Settings>(id ? null : urls.settings);

  if (id && !existing.data) {
    return existing.error ? <ErrorMessage>{existing.error}</ErrorMessage> : <Loading />;
  }
  if (cellars.error) return <ErrorMessage>{cellars.error}</ErrorMessage>;
  if (!cellars.data) return <Loading />;
  if (!id && !settings.data && !settings.error) return <Loading />;
  const wine = id ? existing.data?.wine : undefined;
  return (
    <WineForm
      key={wine?.updatedAt ?? 'new'}
      id={id}
      initial={
        wine
          ? toForm({ ...wine })
          : {
              ...emptyForm,
              cellarId: String(settings.data?.defaultCellarId ?? ''),
              purchaseDate: todayIso(),
            }
      }
      suggestions={suggestions}
      cellars={cellars.data}
    />
  );
}

function WineForm({
  id,
  initial,
  suggestions,
  cellars,
}: {
  id: number | null;
  initial: FormValues;
  suggestions?: WineSuggestions;
  cellars: Cellar[];
}) {
  const [, navigate] = useLocation();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const bind = (key: keyof FormValues) => ({
    name: key,
    value: form[key],
    onChange: (event: { target: { value: string } }) =>
      setForm({ ...form, [key]: event.target.value }),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = toInput(form);
    if (typeof input === 'string') {
      setError(input);
      return;
    }
    setSaving(true);
    try {
      const wine = id ? await api.updateWine(id, input) : await api.createWine(input);
      navigate(`/vins/${wine.id}`, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  const back = id ? `/vins/${id}` : '/';

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-6">
      <PageTitle back={back}>{id ? 'Modifier le vin' : 'Ajouter un vin'}</PageTitle>

      <Section title="Le vin">
        <Field label="Nom *">
          <TextInput required {...bind('name')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <TextInput suggestions={suggestions?.types} {...bind('type')} />
          </Field>
          <Field label="Millésime">
            <TextInput
              type="number"
              inputMode="numeric"
              min={1800}
              max={2200}
              {...bind('vintage')}
            />
          </Field>
        </div>
        <Field label="Appellation">
          <TextInput suggestions={suggestions?.appellations} {...bind('appellation')} />
        </Field>
        <Field label="Producteur">
          <TextInput suggestions={suggestions?.producers} {...bind('producerName')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Région">
            <TextInput suggestions={suggestions?.regions} {...bind('region')} />
          </Field>
          <Field label="Pays">
            <TextInput suggestions={suggestions?.countries} {...bind('country')} />
          </Field>
        </div>
      </Section>

      <Section title="Bouteilles">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={id ? 'Bouteilles achetées' : 'Nombre de bouteilles *'}>
            <TextInput
              type="number"
              inputMode="numeric"
              min={0}
              required
              {...bind('bottlesBought')}
            />
          </Field>
          {id && (
            <Field label="Bouteilles bues">
              <TextInput
                type="number"
                inputMode="numeric"
                min={0}
                required
                {...bind('bottlesDrunk')}
              />
            </Field>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="À boire à partir de" hint="Année, par exemple 2027">
            <TextInput
              type="number"
              inputMode="numeric"
              min={1800}
              max={2200}
              {...bind('drinkFrom')}
            />
          </Field>
          <Field label="À boire avant" hint="Année, par exemple 2035">
            <TextInput
              type="number"
              inputMode="numeric"
              min={1800}
              max={2200}
              {...bind('drinkUntil')}
            />
          </Field>
        </div>
      </Section>

      <Section title="Rangement">
        <Field label="Cave">
          <Select {...bind('cellarId')}>
            <option value="">Aucune</option>
            {cellars.map((cellar) => (
              <option key={cellar.id} value={cellar.id}>
                {cellar.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Casier">
            <TextInput {...bind('rack')} />
          </Field>
          <Field label="Étagère">
            <TextInput {...bind('shelf')} />
          </Field>
        </div>
      </Section>

      <Section title="Achat">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date d’achat">
            <TextInput type="date" {...bind('purchaseDate')} />
          </Field>
          <Field label="Lieu d’achat">
            <TextInput suggestions={suggestions?.purchasePlaces} {...bind('purchasePlace')} />
          </Field>
          <Field label="Prix d’une bouteille (€)">
            <TextInput inputMode="decimal" placeholder="12,50" {...bind('purchasePrice')} />
          </Field>
          <Field label="Valeur actuelle d’une bouteille (€)">
            <TextInput inputMode="decimal" {...bind('value')} />
          </Field>
        </div>
      </Section>

      <Section title="Remarques">
        <TextArea aria-label="Remarques" rows={5} {...bind('remarks')} />
      </Section>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      <Button type="submit" disabled={saving}>
        {saving ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
    </form>
  );
}
