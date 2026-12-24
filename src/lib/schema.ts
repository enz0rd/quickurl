import z from "zod";

// Destino de link só pode ser http(s): javascript:, data: e afins viram XSS no redirecionador.
export function isHttpUrl(value: string) {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

const httpUrl = z.string().max(2048).refine(isHttpUrl, {
  message: "Invalid URL, only http and https links are accepted",
});

export const urlShortenerFormSchema = z.object({
    url: httpUrl,
    turnstile: z.string().min(1, {
      message: "Please verify that you are human by completing the captcha.",
    }),
    slug: z.string().min(6, {
      message: "Please use a slug that is at least 6 characters long"
    }).optional(),
    groupId: z.string().optional(),
  }).strict();;

export const urlShortenerFormSchemaAPI = z.object({
    url: httpUrl,
    slug: z.string().min(6, {
      message: "Please use a slug that is at least 6 characters long"
    }).optional(),
    groupId: z.string().optional(),
}).strict();

export const editLinkSchema = z.object({
  originalUrl: httpUrl.optional(),
  slug: z.string().min(6, {
    message: "Please use a slug that is at least 6 characters long"
  }).optional(),
  groupId: z.string().optional(),
  expDate: z.string().optional(),
  uses: z.number().int().min(0).optional(),
  password: z.string().optional(),
}).strict();

export const MAX_IMPORT_LINKS = 1000;

// Campos fora daqui (slug, timesUsed, userId...) são descartados.
export const importLinksSchema = z.array(z.object({
  originalUrl: httpUrl,
  expDate: z.union([z.string(), z.number()]).optional(),
})).min(1);

export const createApiKeySchema = z.object({
  name: z.string().min(5, {
    message: "Please use a name that is at least 5 characters long"
  }),
  expiresAt: z.string().optional(),
}).strict();

export const createGroupSchema = z.object({
  name: z.string().min(5, {
    message: "Please use a name that is at least 5 characters long"
  }),
  description: z.string().optional(),
  shortName: z.string().max(4, {
    message: "Please use a short name that is at most 4 characters long"
  }),
}).strict();

export const editGroupSchema = z.object({
  name: z.string().min(5, {
    message: "Please use a name that is at least 5 characters long"
  }).optional(),
  description: z.string().optional(),
  shortName: z.string().max(4, {
    message: "Please use a short name that is at most 4 characters long"
  }).optional(),
}).strict();

export type Link = {
  id: string;
  slug: string;
  originalUrl: string;
  userId: string | null;
  uses: number;
  expDate: string;
  createdAt: string;
  updatedAt: string;
  group?: {
    id: string;
    name: string;
    shortName: string | null;
  };
}

export type Group = {
  id: string;
  name: string;
  description: string | null;
  shortName: string | null;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
}