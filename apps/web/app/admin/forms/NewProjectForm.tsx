"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  useForm,
  useFieldArray,
  Path,
  SubmitHandler,
} from "react-hook-form";
import { z } from "zod";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import React from "react";

import { Button }       from "@/components/ui/button";
import { Input }        from "@/components/ui/input";
import { Textarea }     from "@/components/ui/textarea";
import { Checkbox }     from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

// ─── Schema & types ───────────────────────────────────────────────────────────
import {
  createWorkProjectSchema,
  ProjectCategory,
  ProjectIndustry,
  ProjectVisibility,
} from "@/lib/validations";

// ─────────────────────────────────────────────────────────────────────────────
// Default values — every required field seeded so the form is never undefined
// ─────────────────────────────────────────────────────────────────────────────
type FormValues = z.infer<typeof createWorkProjectSchema>;
const defaultValues: FormValues = {
  title: "",
  tagline: "",
  overview: "",
  coverUrl: "",
  coverVideoUrl: "",
  category: "web-application",
  additionalCategories: [],
  industry: "other",
  visibility: "private",
  isFeatured: false,
  publishedAt: undefined,

  designs: {
    lofi: [],
    hifi: [],
  },

  techStack: {
    frontend: [],
    backend: [],
    database: [],
    infrastructure: [],
    aiMl: [],
    thirdPartyServices: [],
    stackRationale: "",
    displayBadges: [],
  },

  outcomes: [],
  links: [],

  seo: {
    title: "",
    description: "",
    ogImageUrl: "",
    keywords: [],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers — comma-separated string ↔ string[]
// ─────────────────────────────────────────────────────────────────────────────

/** Renders a string[] field as a comma-separated <Input>. */
const ArrayInput = ({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) => (
  <Input
    placeholder={placeholder ?? "Comma-separated values"}
    value={value.join(", ")}
    onChange={(e) =>
      onChange(
        e.target.value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    }
    className="form-input"
  />
);

// ─────────────────────────────────────────────────────────────────────────────
// Section wrapper — keeps the form visually grouped
// ─────────────────────────────────────────────────────────────────────────────

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <fieldset className="space-y-4 rounded-lg border border-border p-5">
    <legend className="px-1 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
      {title}
    </legend>
    {children}
  </fieldset>
);

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface AddProjectFormProps {
  type:          "create" | "update";
 initialValues?: Partial<FormValues>;
  projectId?:    string; // required when type === "update"
}

// ─────────────────────────────────────────────────────────────────────────────
// Form
// ─────────────────────────────────────────────────────────────────────────────

const AddProjectForm = ({
  type,
  initialValues,
  projectId,
}: AddProjectFormProps) => {
  const router = useRouter();

  type FormValues = z.infer<typeof createWorkProjectSchema>;

const form = useForm<FormValues>({
  resolver: zodResolver(createWorkProjectSchema),
  defaultValues: {
    ...defaultValues,
    ...(initialValues ?? {}),
  },
});

  // ── Field arrays for dynamic lists ────────────────────────────────────────

  const outcomes = useFieldArray({ control: form.control, name: "outcomes" });
  const links    = useFieldArray({ control: form.control, name: "links"    });
  const lofi     = useFieldArray({ control: form.control, name: "designs.lofi" });
  const hifi     = useFieldArray({ control: form.control, name: "designs.hifi" });

  // ── Submit ─────────────────────────────────────────────────────────────────

 const onSubmit: SubmitHandler<FormValues> = async (values) => {
    try {
      const endpoint =
        type === "create"
          ? "/api/projects"
          : `/api/projects/${projectId}`;

      const method = type === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(values),
      });

      if (!res.ok) throw new Error(await res.text());

      toast.success(
        type === "create"
          ? "Project created successfully."
          : "Project updated successfully."
      );

      router.push("/admin/projects");
      router.refresh();
    } catch (err) {
      toast.error("Something went wrong. Please try again.");
      console.error(err);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="w-full space-y-8"
      >

        {/* ── ① IDENTITY ───────────────────────────────────────────────── */}
        <Section title="Identity">

          {/* Title */}
          <FormField<FormValues>
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project Title</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Keja Connect" className="form-input" {...field} />
                </FormControl>
                <FormDescription>
                  The slug is auto-generated from this title on save.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Tagline */}
          <FormField
            control={form.control}
            name="tagline"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tagline</FormLabel>
                <FormControl>
                  <Input
                    placeholder="One-liner shown on project cards"
                    className="form-input"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Visibility + Featured */}
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="visibility"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Visibility</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="form-input">
                        <SelectValue placeholder="Select visibility" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ProjectVisibility.options.map((v) => (
                        <SelectItem key={v} value={v} className="capitalize">
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isFeatured"
              render={({ field }) => (
                <FormItem className="flex items-end gap-3 pb-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="cursor-pointer">Feature this project</FormLabel>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </Section>

        {/* ── ② CLASSIFICATION ─────────────────────────────────────────── */}
        <Section title="Classification">

          {/* Primary Category */}
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Primary Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="form-input">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ProjectCategory.options.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c.replace(/-/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Industry */}
          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Industry</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="form-input">
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ProjectIndustry.options.map((i) => (
                      <SelectItem key={i} value={i} className="capitalize">
                        {i.replace(/-/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        {/* ── ③ OVERVIEW ───────────────────────────────────────────────── */}
        <Section title="Overview">
          <FormField
            control={form.control}
            name="overview"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project Overview</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="2–4 sentences: what was built, for whom, and why it mattered."
                    className="form-input min-h-[120px] resize-y"
                    {...field}
                  />
                </FormControl>
                <FormDescription>Max 600 characters.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        {/* ── ④ COVER ──────────────────────────────────────────────────── */}
        <Section title="Cover">

          <FormField
            control={form.control}
            name="coverUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cover Image URL</FormLabel>
                <FormControl>
                  <Input
                    type="url"
                    placeholder="https://cdn.example.com/project-cover.png"
                    className="form-input"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Used as the project card hero and og:image.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="coverVideoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cover Video URL <span className="text-muted-foreground">(optional)</span></FormLabel>
                <FormControl>
                  <Input
                    type="url"
                    placeholder="https://cdn.example.com/preview.mp4"
                    className="form-input"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormDescription>
                  Short mp4/webm loop. Autoplays muted on card hover.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        {/* ── ⑤ DESIGNS — LO-FI & HI-FI ──────────────────────────────── */}
        <Section title="Designs — Lo-Fi & Hi-Fi">

          {(["lofi", "hifi"] as const).map((fidelity) => {
            const fa = fidelity === "lofi" ? lofi : hifi;

            return (
              <div key={fidelity} className="space-y-3">
                <p className="text-sm font-medium capitalize">{fidelity === "lofi" ? "Lo-Fi" : "Hi-Fi"}</p>

                {fa.fields.map((f, idx) => (
                  <div
                    key={f.id}
                    className="grid grid-cols-1 gap-3 rounded-md border border-border p-3 sm:grid-cols-2"
                  >
                    {/* Type */}
                    <FormField
                      control={form.control}
                      name={`designs.${fidelity}.${idx}.type`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Asset Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="form-input">
                                <SelectValue placeholder="Type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="figma_embed">Figma Embed</SelectItem>
                              <SelectItem value="image_url">Image URL</SelectItem>
                              <SelectItem value="file_upload">File Upload</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* URL / Key — shown contextually */}
                    {(() => {
                      const type = form.watch(`designs.${fidelity}.${idx}.type`);

                      if (type === "figma_embed")
                        return (
                          <FormField
                            control={form.control}
                            name={`designs.${fidelity}.${idx}.figmaUrl`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Figma URL</FormLabel>
                                <FormControl>
                                  <Input type="url" placeholder="https://figma.com/..." className="form-input" {...field} value={field.value ?? ""} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        );

                      if (type === "image_url")
                        return (
                          <FormField
                            control={form.control}
                            name={`designs.${fidelity}.${idx}.imageUrl`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Image URL</FormLabel>
                                <FormControl>
                                  <Input type="url" placeholder="https://cdn.example.com/..." className="form-input" {...field} value={field.value ?? ""} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        );

                      if (type === "file_upload")
                        return (
                          <FormField
                            control={form.control}
                            name={`designs.${fidelity}.${idx}.fileKey`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Storage Key</FormLabel>
                                <FormControl>
                                  <Input placeholder="projects/lofi/keja-connect.png" className="form-input" {...field} value={field.value ?? ""} />
                                </FormControl>
                                <FormDescription>S3 key or Cloudinary public_id.</FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        );

                      return null;
                    })()}

                    {/* Caption */}
                    <FormField
                      control={form.control}
                      name={`designs.${fidelity}.${idx}.caption`}
                      render={({ field }) => (
                        <FormItem className="sm:col-span-2">
                          <FormLabel>Caption <span className="text-muted-foreground">(optional)</span></FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Onboarding flow wireframe" className="form-input" {...field} value={field.value ?? ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive sm:col-span-2 w-fit"
                      onClick={() => fa.remove(idx)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    fa.append({
                      id:           crypto.randomUUID(),
                      fidelity,
                      type:         "image_url",
                      displayOrder: fa.fields.length,
                      isCover:      false,
                    })
                  }
                >
                  + Add {fidelity === "lofi" ? "Lo-Fi" : "Hi-Fi"} Asset
                </Button>
              </div>
            );
          })}
        </Section>

        {/* ── ⑥ TECH STACK ─────────────────────────────────────────────── */}
        <Section title="Tech Stack">
          {(
            [
              ["frontend",           "Frontend",            "Next.js, Tailwind CSS"],
              ["backend",            "Backend",             "Node.js, tRPC"],
              ["database",           "Database",            "PostgreSQL, Drizzle ORM"],
              ["infrastructure",     "Infrastructure",      "Vercel, Cloudflare, S3"],
              ["aiMl",               "AI / ML",             "Claude API, LangChain"],
              ["thirdPartyServices", "Third-Party Services","Stripe, Clerk, Resend"],
            ] as const
          ).map(([name, label, placeholder]) => (
            <FormField
              key={name}
              control={form.control}
              name={`techStack.${name}`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <ArrayInput
                      value={field.value as string[]}
                      onChange={field.onChange}
                      placeholder={placeholder}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}

          <FormField
            control={form.control}
            name="techStack.stackRationale"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Stack Rationale <span className="text-muted-foreground">(optional)</span></FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Why this stack? e.g. We chose Neon + Drizzle for serverless-friendly connection pooling…"
                    className="form-input min-h-[100px] resize-y"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        {/* ── ⑦ OUTCOMES ───────────────────────────────────────────────── */}
        <Section title="Outcomes">
          {outcomes.fields.map((f, idx) => (
            <div
              key={f.id}
              className="grid grid-cols-1 gap-3 rounded-md border border-border p-3 sm:grid-cols-3"
            >
              <FormField
                control={form.control}
                name={`outcomes.${idx}.value`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Value</FormLabel>
                    <FormControl>
                      <Input placeholder="60%" className="form-input" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`outcomes.${idx}.label`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label</FormLabel>
                    <FormControl>
                      <Input placeholder="Faster onboarding" className="form-input" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`outcomes.${idx}.context`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Context <span className="text-muted-foreground">(optional)</span></FormLabel>
                    <FormControl>
                      <Input placeholder="Measured over 30 days post-launch" className="form-input" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive sm:col-span-3 w-fit"
                onClick={() => outcomes.remove(idx)}
              >
                Remove
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => outcomes.append({ label: "", value: "", context: "" })}
          >
            + Add Outcome
          </Button>
        </Section>

        {/* ── ⑧ LINKS ──────────────────────────────────────────────────── */}
        <Section title="External Links">
          {links.fields.map((f, idx) => (
            <div
              key={f.id}
              className="grid grid-cols-1 gap-3 rounded-md border border-border p-3 sm:grid-cols-3"
            >
              <FormField
                control={form.control}
                name={`links.${idx}.label`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label</FormLabel>
                    <FormControl>
                      <Input placeholder="Live Site" className="form-input" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`links.${idx}.url`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL</FormLabel>
                    <FormControl>
                      <Input type="url" placeholder="https://..." className="form-input" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`links.${idx}.type`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="form-input">
                          <SelectValue placeholder="Type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {["live","demo","case_study","figma","docs","other"].map((t) => (
                          <SelectItem key={t} value={t} className="capitalize">
                            {t.replace(/_/g, " ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive sm:col-span-3 w-fit"
                onClick={() => links.remove(idx)}
              >
                Remove
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => links.append({ label: "", url: "", type: "live" })}
          >
            + Add Link
          </Button>
        </Section>

        {/* ── ⑨ SEO ────────────────────────────────────────────────────── */}
        <Section title="SEO">
          <FormField
            control={form.control}
            name="seo.title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>SEO Title <span className="text-muted-foreground">(optional)</span></FormLabel>
                <FormControl>
                  <Input placeholder="70 characters max" className="form-input" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="seo.description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meta Description <span className="text-muted-foreground">(optional)</span></FormLabel>
                <FormControl>
                  <Textarea placeholder="160 characters max" className="form-input" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="seo.keywords"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Keywords <span className="text-muted-foreground">(optional)</span></FormLabel>
                <FormControl>
                  <ArrayInput
                    value={field.value ?? []}
                    onChange={field.onChange}
                    placeholder="saas, marketplace, fintech"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        {/* ── Submit ───────────────────────────────────────────────────── */}
        <Button
          type="submit"
          className="form-btn w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting
            ? type === "create" ? "Creating…" : "Saving…"
            : type === "create" ? "Create Project" : "Save Changes"}
        </Button>

      </form>
    </Form>
  );
};

export default AddProjectForm;