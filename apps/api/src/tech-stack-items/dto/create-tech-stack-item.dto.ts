import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';

// The 7 layers grouping the Tech Stack tab on /verticals-stack — see
// "VERTICALS AND STACKS.md" §2 (<StackChipEditor>).
export const TECH_STACK_LAYERS = [
  'frontend',
  'backend',
  'data',
  'realtime_payments',
  'maps_storage',
  'deploy',
  'ai',
] as const;
export type TechStackLayer = (typeof TECH_STACK_LAYERS)[number];

export class CreateTechStackItemDto {
  @IsString()
  @Length(1, 100)
  name!: string;

  @IsString()
  @Length(1, 120)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase, alphanumeric, and hyphen-separated',
  })
  slug!: string;

  @IsIn(TECH_STACK_LAYERS)
  layer!: TechStackLayer;

  @IsOptional()
  @IsBoolean()
  isAddon?: boolean;

  @IsOptional()
  @IsString()
  @Length(1, 255)
  seoTitle?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
