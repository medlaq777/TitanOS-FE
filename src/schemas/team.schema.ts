import { z } from "zod";
import type { Team } from "@/features/teams/teams.types";

const optionalTrim = z.string().optional();

function optionalUrl(msg: string) {
  return optionalTrim.refine((v) => !v?.trim() || /^https?:\/\/.+/i.test(v.trim()), msg);
}


export const teamFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  shortName: optionalTrim,
  slogan: optionalTrim,
  description: optionalTrim,
  logoUrl: optionalUrl("Logo must be a valid http(s) URL or empty"),
  colorsCsv: optionalTrim,
  country: optionalTrim,
  city: optionalTrim,
  stadium: optionalTrim,
  stadiumCapacity: optionalTrim,
  founded: optionalTrim,
  trophyCount: optionalTrim,
  status: z.enum(["active", "inactive"])
});

export type TeamFormValues = z.infer<typeof teamFormSchema>;

export function teamFormDefaults(): TeamFormValues {
  return {
    name: "",
    shortName: "",
    slogan: "",
    description: "",
    logoUrl: "",
    colorsCsv: "",
    country: "",
    city: "",
    stadium: "",
    stadiumCapacity: "",
    founded: "",
    trophyCount: "",
    status: "active"
  };
}

function parseOptionalInt(s: string | undefined): number | undefined {
  if (!s?.trim()) return undefined;
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : undefined;
}


export function teamFormToApiBody(values: TeamFormValues): Record<string, unknown> {
  const cap = (s: string | undefined) => {
    const t = s?.trim();
    return t || undefined;
  };
  const colors = values.colorsCsv?.
  split(",").
  map((c) => c.trim()).
  filter(Boolean);
  const body: Record<string, unknown> = {
    name: values.name.trim(),
    status: values.status
  };
  const sn = cap(values.shortName);
  if (sn) body.shortName = sn;
  const sg = cap(values.slogan);
  if (sg) body.slogan = sg;
  const desc = cap(values.description);
  if (desc) body.description = desc;
  const logo = cap(values.logoUrl);
  if (logo) body.logoUrl = logo;
  if (colors?.length) body.colors = colors;
  const country = cap(values.country);
  if (country) body.country = country;
  const city = cap(values.city);
  if (city) body.city = city;
  const stadium = cap(values.stadium);
  if (stadium) body.stadium = stadium;
  const capN = parseOptionalInt(values.stadiumCapacity);
  if (capN !== undefined) body.stadiumCapacity = capN;
  const founded = parseOptionalInt(values.founded);
  if (founded !== undefined) body.founded = founded;
  const trophies = parseOptionalInt(values.trophyCount);
  if (trophies !== undefined) body.trophyCount = trophies;
  return body;
}

export function teamToFormValues(t: Team): TeamFormValues {
  return {
    name: t.name,
    shortName: t.shortName ?? "",
    slogan: t.slogan ?? "",
    description: t.description ?? "",
    logoUrl: t.logoUrl ?? "",
    colorsCsv: Array.isArray(t.colors) ? t.colors.join(", ") : "",
    country: t.country ?? "",
    city: t.city ?? "",
    stadium: t.stadium ?? "",
    stadiumCapacity: t.stadiumCapacity != null ? String(t.stadiumCapacity) : "",
    founded: t.founded != null ? String(t.founded) : "",
    trophyCount: t.trophyCount != null ? String(t.trophyCount) : "",
    status: t.status === "inactive" ? "inactive" : "active"
  };
}
