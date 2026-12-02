import { IsOptional, IsString, Length } from 'class-validator';

// POST /admin/verticals — see "VERTICALS AND STACKS.md" §2 (Verticals tab).
// No status field: unlike case_studies/services, a saved vertical is
// always live (doc §1) — nothing here to gate on draft/published.
export class CreateVerticalDto {
  @IsString()
  @Length(1, 150)
  name!: string;

  // Emoji or an ImageKit URL, same convention as services.icon.
  @IsOptional()
  @IsString()
  @Length(1, 500)
  icon?: string;

  // Free text, e.g. "hotels, villas, tour operators" — never filtered or
  // linked against (doc §4), so no structured list/array field.
  @IsOptional()
  @IsString()
  examples?: string;
}
