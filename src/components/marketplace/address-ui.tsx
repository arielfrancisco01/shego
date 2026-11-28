import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LocateFixed, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/marketplace/auth-ui";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api";
import {
  createAddress,
  deleteAddress,
  setDefaultAddress,
  reverseGeocode,
  updateAddress,
  type Address,
  type AddressInput,
  type ReverseGeocodeResult,
} from "@/lib/orders-api";
import { ADDRESSES_KEY, useAddresses, useProvinces } from "@/lib/orders-hooks";

export type AddressFormValues = {
  label: string;
  recipient_name: string;
  phone: string;
  province: string;
  municipality: string;
  neighbourhood: string;
  street: string;
  reference: string;
  latitude: number | undefined;
  longitude: number | undefined;
  is_default: boolean;
};

export const emptyAddress = (defaults: Partial<AddressFormValues> = {}): AddressFormValues => ({
  label: "",
  recipient_name: "",
  phone: "",
  province: "",
  municipality: "",
  neighbourhood: "",
  street: "",
  reference: "",
  latitude: undefined,
  longitude: undefined,
  is_default: false,
  ...defaults,
});

export const toFormValues = (address: Address): AddressFormValues => ({
  label: address.label ?? "",
  recipient_name: address.recipient_name,
  phone: address.phone,
  province: address.province.slug,
  municipality: address.municipality,
  neighbourhood: address.neighbourhood ?? "",
  street: address.street,
  reference: address.reference ?? "",
  latitude: address.latitude ?? undefined,
  longitude: address.longitude ?? undefined,
  is_default: address.is_default,
});

/** Texto vazio é omitido; só envia o que foi preenchido. */
export function toAddressInput(values: AddressFormValues): AddressInput {
  const input: AddressInput = {
    recipient_name: values.recipient_name.trim(),
    phone: values.phone.trim(),
    province: values.province,
    municipality: values.municipality.trim(),
    street: values.street.trim(),
  };
  if (values.label.trim()) input.label = values.label.trim();
  if (values.neighbourhood.trim()) input.neighbourhood = values.neighbourhood.trim();
  if (values.reference.trim()) input.reference = values.reference.trim();
  if (values.latitude !== undefined && values.longitude !== undefined) {
    input.latitude = values.latitude;
    input.longitude = values.longitude;
  }
  if (values.is_default) input.is_default = true;
  return input;
}

/**
 * Aplica ao formulário o que a geocodificação inversa conseguiu identificar. Só substitui os campos
 * para os quais veio um valor. `missing` lista os campos obrigatórios que continuam vazios.
 */
export function mergeGeocoded(
  values: AddressFormValues,
  geo: ReverseGeocodeResult,
): { values: AddressFormValues; missing: string[] } {
  const merged: AddressFormValues = {
    ...values,
    ...(geo.province ? { province: geo.province.slug } : {}),
    ...(geo.municipality ? { municipality: geo.municipality } : {}),
    ...(geo.neighbourhood ? { neighbourhood: geo.neighbourhood } : {}),
    ...(geo.street ? { street: geo.street } : {}),
  };

  const missing: string[] = [];
  if (!merged.province) missing.push("província");
  if (!merged.municipality.trim()) missing.push("município");
  if (!merged.street.trim()) missing.push("rua");

  return { values: merged, missing };
}

/** Texto que explica ao utilizador o que foi preenchido e o que falta confirmar. */
export function describeGeocoded(missing: string[], accuracyMeters: number | undefined): string {
  const base =
    missing.length === 0
      ? "Preenchemos a morada com a sua localização. Confirme os dados antes de continuar."
      : `Preenchemos o que foi possível. Falta preencher: ${missing.join(", ")}.`;

  const imprecise =
    accuracyMeters !== undefined && accuracyMeters > 500
      ? ` A localização é pouco precisa (cerca de ${Math.round(accuracyMeters)} m); confirme se o município e o bairro estão certos.`
      : "";

  return base + imprecise;
}

/** Campos da morada (usados nas moradas da conta e no checkout). */
export function AddressFields({
  values,
  onChange,
  errors = {},
  prefix = "address",
  errorPrefix = "",
}: {
  values: AddressFormValues;
  onChange: (values: AddressFormValues) => void;
  errors?: Record<string, string>;
  prefix?: string;
  /** Prefixo das chaves de erro vindas da API (ex.: "address." no checkout). */
  errorPrefix?: string;
}) {
  const provinces = useProvinces();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string>();
  const [locationNote, setLocationNote] = useState<string>();
  const set = (field: keyof AddressFormValues) => (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...values, [field]: event.target.value });
  const err = (field: string) => errors[`${errorPrefix}${field}`];

  function useMyLocation() {
    setLocationError(undefined);
    setLocationNote(undefined);
    if (!("geolocation" in navigator)) {
      setLocationError("O seu navegador não permite obter a localização.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        let next: AddressFormValues = { ...values, latitude, longitude };

        try {
          // Preenche província, município, bairro e rua a partir das coordenadas.
          const merged = mergeGeocoded(next, await reverseGeocode(latitude, longitude));
          next = merged.values;
          setLocationNote(describeGeocoded(merged.missing, accuracy));
        } catch {
          setLocationNote(
            "Guardámos a sua localização, mas não conseguimos preencher a morada. Escreva-a à mão.",
          );
        }

        onChange(next);
        setLocating(false);
      },
      () => {
        setLocationError(
          "Não foi possível obter a localização. Pode continuar só com a morada escrita.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <>
      <Field
        id={`${prefix}-recipient`}
        label="Nome de quem recebe"
        autoComplete="name"
        required
        value={values.recipient_name}
        onChange={set("recipient_name")}
        error={err("recipient_name")}
      />
      <div className="form-two-columns">
        <Field
          id={`${prefix}-phone`}
          label="Telefone"
          type="tel"
          autoComplete="tel"
          placeholder="9xx xxx xxx"
          required
          value={values.phone}
          onChange={set("phone")}
          error={err("phone")}
        />
        <div className="form-field">
          <Label htmlFor={`${prefix}-province`}>Província</Label>
          <select
            id={`${prefix}-province`}
            className="select-native"
            required
            value={values.province}
            onChange={(event) => onChange({ ...values, province: event.target.value })}
            aria-invalid={err("province") ? true : undefined}
          >
            <option value="">Escolha a província</option>
            {(provinces.data ?? []).map((province) => (
              <option key={province.slug} value={province.slug}>
                {province.name}
              </option>
            ))}
          </select>
          {err("province") && (
            <p className="field-error" role="alert">
              {err("province")}
            </p>
          )}
        </div>
      </div>
      <div className="form-two-columns">
        <Field
          id={`${prefix}-municipality`}
          label="Município"
          required
          value={values.municipality}
          onChange={set("municipality")}
          error={err("municipality")}
        />
        <Field
          id={`${prefix}-neighbourhood`}
          label="Bairro (opcional)"
          value={values.neighbourhood}
          onChange={set("neighbourhood")}
          error={err("neighbourhood")}
        />
      </div>
      <Field
        id={`${prefix}-street`}
        label="Rua e número da casa"
        autoComplete="street-address"
        required
        value={values.street}
        onChange={set("street")}
        error={err("street")}
      />
      <Field
        id={`${prefix}-reference`}
        label="Ponto de referência (opcional)"
        placeholder="Perto de… (ajuda o entregador)"
        value={values.reference}
        onChange={set("reference")}
        error={err("reference")}
      />
      <div className="location-row">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={useMyLocation}
          disabled={locating}
        >
          <LocateFixed /> {locating ? "A obter localização…" : "Usar a minha localização actual"}
        </Button>
        {values.latitude !== undefined && values.longitude !== undefined && (
          <span className="field-hint">
            Localização registada.{" "}
            <button
              type="button"
              className="link-button"
              onClick={() => onChange({ ...values, latitude: undefined, longitude: undefined })}
            >
              Remover
            </button>
          </span>
        )}
        {locationNote && (
          <span className="field-hint" role="status">
            {locationNote}
          </span>
        )}
        {locationError && (
          <span className="field-error" role="alert">
            {locationError}
          </span>
        )}
      </div>
    </>
  );
}

export function AddressCardText({ address }: { address: Address | AddressFormValues }) {
  const province =
    "province" in address && typeof address.province === "object" ? address.province.name : "";
  return (
    <span className="choice-text">
      <strong>{address.label || address.recipient_name}</strong>
      <small>
        {address.street}
        {address.neighbourhood ? `, ${address.neighbourhood}` : ""}
      </small>
      <small>
        {address.municipality}
        {province ? `, ${province}` : ""} · {address.phone}
      </small>
    </span>
  );
}

/** Painel "Os seus endereços" da conta: ver, adicionar, editar, apagar e escolher a preferida. */
export function AddressesPanel({
  defaultName,
  defaultPhone,
}: {
  defaultName: string;
  defaultPhone: string;
}) {
  const queryClient = useQueryClient();
  const addresses = useAddresses();
  const [editing, setEditing] = useState<{ id: string | null; values: AddressFormValues } | null>(
    null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();

  const refresh = () => queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
  const failure = (error: unknown) => {
    if (error instanceof ApiError) {
      setErrors(error.fieldErrors());
      if (error.status !== 422) setMessage(error.message);
    } else setMessage("Ocorreu um erro inesperado.");
  };

  const save = useMutation({
    mutationFn: ({ id, values }: { id: string | null; values: AddressFormValues }) =>
      id ? updateAddress(id, toAddressInput(values)) : createAddress(toAddressInput(values)),
    onSuccess: async () => {
      await refresh();
      setEditing(null);
      toast.success("Endereço guardado.");
    },
    onError: failure,
  });
  const makeDefault = useMutation({
    mutationFn: setDefaultAddress,
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Erro."),
  });
  const remove = useMutation({
    mutationFn: deleteAddress,
    onSuccess: async () => {
      await refresh();
      toast.success("Endereço apagado.");
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Erro."),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setErrors({});
    setMessage(undefined);
    save.mutate(editing);
  }

  const startEditing = (id: string | null, values: AddressFormValues) => {
    setErrors({});
    setMessage(undefined);
    setEditing({ id, values });
  };

  const list = addresses.data ?? [];

  return (
    <section className="account-panel" id="addresses">
      <div className="account-panel-heading">
        <div>
          <span className="eyebrow">Entrega</span>
          <h2>Os seus endereços</h2>
        </div>
        {!editing && (
          <Button
            variant="outline"
            onClick={() =>
              startEditing(null, emptyAddress({ recipient_name: defaultName, phone: defaultPhone }))
            }
          >
            Adicionar endereço
          </Button>
        )}
      </div>

      {addresses.isPending && <p className="account-empty">A carregar os seus endereços…</p>}
      {!addresses.isPending && list.length === 0 && !editing && (
        <p className="account-empty">
          Ainda não tem endereços guardados. Adicione um para comprar mais depressa.
        </p>
      )}

      <div className="address-list">
        {list.map((address) => (
          <div className="address-card" key={address.id}>
            <MapPin aria-hidden="true" />
            <AddressCardText address={address} />
            {address.is_default && <span className="badge-default">Preferida</span>}
            <span className="address-actions">
              {!address.is_default && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => makeDefault.mutate(address.id)}
                >
                  Tornar preferida
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => startEditing(address.id, toFormValues(address))}
              >
                Editar
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => remove.mutate(address.id)}
                disabled={remove.isPending}
              >
                Apagar
              </Button>
            </span>
          </div>
        ))}
      </div>

      {editing && (
        <form className="auth-form account-form" onSubmit={submit} noValidate>
          <h3>{editing.id ? "Editar endereço" : "Novo endereço"}</h3>
          <FormMessage>{message}</FormMessage>
          <Field
            id="address-label"
            label="Nome do endereço (opcional)"
            placeholder="Casa, Trabalho…"
            value={editing.values.label}
            onChange={(event) =>
              setEditing({ ...editing, values: { ...editing.values, label: event.target.value } })
            }
            error={errors["label"]}
          />
          <AddressFields
            values={editing.values}
            onChange={(values) => setEditing({ ...editing, values })}
            errors={errors}
          />
          <label className="auth-check">
            <input
              type="checkbox"
              checked={editing.values.is_default}
              onChange={(event) =>
                setEditing({
                  ...editing,
                  values: { ...editing.values, is_default: event.target.checked },
                })
              }
            />
            Usar como endereço preferido
          </label>
          <div className="form-actions-row">
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "A guardar…" : "Guardar endereço"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
