import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  Min,
} from 'class-validator';

export const CLIENT_TYPES = ['company', 'individual'] as const;
export type ClientType = (typeof CLIENT_TYPES)[number];

// POST /admin/clients — see "CLIENT INFORMATION ARCHITECTURE.md" §0/§1/§2
// (Tab 1 — Details, <ClientForm>). `client_type` decides which fields
// apply — doc §0 "A client isn't always a company": `displayName`/
// `avatarUrl` are generic (company name+logo, or a person's name+photo);
// `contact*` only makes sense when clientType = 'company' (the UI hides
// that section for an individual client, doc §2 — not enforced here as a
// cross-field rule, since that's explicitly a UI-only concern in the doc).
export class CreateClientDto {
  @IsOptional()
  @IsIn(CLIENT_TYPES)
  clientType?: ClientType;

  @IsString()
  @Length(1, 255)
  displayName!: string;

  @IsString()
  @Length(1, 120)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase, alphanumeric, and hyphen-separated',
  })
  slug!: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  avatarUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  websiteUrl?: string;

  @IsOptional()
  @IsString()
  description?: string;

  // Read-only dropdown sourced from the Verticals & Stack module (doc §1) —
  // this module never writes to `verticals`, just links to an existing row.
  @IsOptional()
  @IsUUID()
  verticalId?: string;

  // Point of contact ≠ testimonial author (doc §0) — who Kvuli actually
  // dealt with, not who's quoted in a testimonial.
  @IsOptional()
  @IsString()
  @Length(1, 255)
  contactName?: string;

  @IsOptional()
  @IsString()
  @Length(1, 255)
  contactTitle?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  contactPhotoUrl?: string;

  // Doc §4/§5: the anonymization gate. Defaults to false in the schema —
  // opt-in to public display, not opt-out.
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
