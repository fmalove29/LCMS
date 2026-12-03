import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../../../core/supabase/database.types";
import type {
  LendingRepository,
  LendingWorkspace,
  LendingAction,
  ProductImageUpload,
} from "../domain/lending-repository";
import {
  productImageMaxBytes,
  productImageTypes,
} from "../domain/lending-repository";
export function decodeWorkspace(value: unknown): LendingWorkspace {
  if (!value || typeof value !== "object")
    throw new Error("Invalid workspace response.");
  const row = value as Record<string, unknown>;
  for (const key of [
    "customers",
    "loans",
    "payments",
    "plans",
    "products",
    "orders",
    "brands",
    "categories",
    "notifications",
    "users",
    "roles",
    "followUps",
  ])
    if (!Array.isArray(row[key]))
      throw new Error("Invalid workspace response.");
  if (
    typeof row.asOf !== "string" ||
    typeof row.isStaff !== "boolean" ||
    typeof row.isOwner !== "boolean"
  )
    throw new Error("Invalid workspace response.");
  return { ...row, locale: "en-PH", currency: "PHP" } as LendingWorkspace;
}
export class SupabaseLendingRepository implements LendingRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}
  async load() {
    const {
      data: { user },
      error: authError,
    } = await this.client.auth.getUser();
    if (authError || !user) throw new Error("Sign in to load your workspace.");
    const { data, error } = await this.client.rpc("lending_workspace");
    if (error)
      throw new Error(
        "Unable to load saved records. Check your access and connection.",
      );
    const workspace = decodeWorkspace(data);
    const paths = [
      ...new Set(
        workspace.products.flatMap((p) => (p.imagePath ? [p.imagePath] : [])),
      ),
    ];
    const urls = new Map<string, string>();
    if (paths.length) {
      // Photo availability must not prevent reading authorized financial records.
      try {
        const { data: signed } = await this.client.storage
          .from("product-images")
          .createSignedUrls(paths, 3600);
        for (const image of signed ?? [])
          if (image.path && image.signedUrl && !image.error)
            urls.set(image.path, image.signedUrl);
      } catch {
        /* The presentation shows an unavailable-photo state. */
      }
    }
    return {
      ...workspace,
      products: workspace.products.map((p) => ({
        ...p,
        imagePath: p.imagePath ?? null,
        imageUrl: p.imagePath ? (urls.get(p.imagePath) ?? null) : null,
      })),
    };
  }
  async uploadProductImage(image: ProductImageUpload, uploadId: string) {
    const extension = (
      {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      } as Record<string, string>
    )[image.contentType];
    if (
      !extension ||
      !productImageTypes.includes(
        image.contentType as (typeof productImageTypes)[number],
      ) ||
      !image.bytes.byteLength ||
      image.bytes.byteLength > productImageMaxBytes
    )
      throw new Error("Choose a JPG, PNG or WebP image up to 5 MB.");
    if (!/^[a-f0-9-]{36}$/.test(uploadId))
      throw new Error("Invalid image upload request.");
    const {
      data: { user },
      error: authError,
    } = await this.client.auth.getUser();
    if (authError || !user)
      throw new Error("Sign in before uploading a product image.");
    const path = `${user.id}/${uploadId}.${extension}`;
    const bucket = this.client.storage.from("product-images");
    const bytes = new Uint8Array(image.bytes);
    const { error } = await bucket.upload(path, bytes, {
      contentType: image.contentType,
      upsert: false,
      cacheControl: "3600",
    });
    if (error) {
      // A lost response can leave the immutable object saved. Confirm exact bytes on retry.
      if ("statusCode" in error && String(error.statusCode) === "409") {
        const { data: existing } = await bucket.download(path);
        if (existing) {
          const saved = new Uint8Array(await existing.arrayBuffer());
          if (
            saved.length === bytes.length &&
            saved.every((value, index) => value === bytes[index])
          )
            return path;
        }
      }
      throw new Error(
        "Image upload failed. Check your access and connection, then retry.",
      );
    }
    return path;
  }
  async execute(
    action: LendingAction,
    payload: Record<string, unknown>,
    requestId: string,
  ) {
    if (action === "customer.enroll") {
      const { initialPassword, ...customer } = payload;
      const { data, error } = await this.client.functions.invoke(
        "enroll-customer",
        {
          body: { requestId, payload: customer, password: initialPassword },
        },
      );
      if (error) {
        // Only expose the function's documented error codes, never raw Auth errors.
        const context = "context" in error ? error.context : undefined;
        let code = "";
        if (context instanceof Response) {
          const body = await context.json().catch(() => null);
          code = body?.code ?? "";
        }
        const messages: Record<string, string> = {
          unauthorized: "Sign in again before enrolling a customer.",
          forbidden: "Staff access is required to enroll customers.",
          invalid_input:
            "Check the customer details and enter an initial password of 6–128 characters.",
          email_exists:
            "An Auth account already uses this email. Use a different email or contact the administrator to link the existing account.",
          weak_password:
            "Choose a stronger initial password that meets the project's password requirements.",
          request_conflict:
            "This enrollment request changed. Restore the original details and retry.",
          enrollment_incomplete:
            "The login was created, but enrollment could not finish. Retry with the same details to finish linking the account.",
        };
        throw new Error(
          messages[code] ??
            "Unable to enroll the customer. Retry with the same details.",
        );
      }
      if (!data || typeof data.id !== "string")
        throw new Error("The server returned an invalid enrollment result.");
      return { id: data.id };
    }
    const { data, error } = await this.client.rpc("execute_lending_command", {
      p_action: action,
      p_payload: payload as Json,
      p_request_id: requestId,
    });
    if (error) {
      if (error.code === "42501")
        throw new Error("You do not have permission for this action.");
      if (error.code === "40001")
        throw new Error("This record changed. Refresh and try again.");
      if (error.code === "23505")
        throw new Error(
          action === "product.save"
            ? "This product code is already in use."
            : action === "brand.save"
              ? "A brand with this name already exists."
              : action === "category.save"
                ? "A category with this name already exists."
                : "This reference or linked Auth user is already in use.",
        );
      if (error.code === "22023") throw new Error(error.message);
      throw new Error(
        "The change could not be saved. Check the values and try again.",
      );
    }
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      typeof data.id !== "string"
    )
      throw new Error("The server returned an invalid command result.");
    return { id: data.id };
  }
  watchSession(callback: () => void) {
    let previous: string | null | undefined;
    const {
      data: { subscription },
    } = this.client.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null;
      if (id !== previous) {
        previous = id;
        callback();
      }
    });
    return () => subscription.unsubscribe();
  }
}
