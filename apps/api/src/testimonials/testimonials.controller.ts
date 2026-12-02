import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TestimonialsService } from './testimonials.service';
import { CreateTestimonialDto } from './dto/create-testimonial.dto';
import { UpdateTestimonialDto } from './dto/update-testimonial.dto';

// Admin CRUD, scoped under a client — see
// "TESTIMONIAL INFORMATION ARCHITECTURE.md" §0/§4: "Testimonials are
// created and edited from /clients/[id]'s second tab, never from a
// standalone route" — creation still only happens here, scoped to "which
// client is this about." (The unscoped list on TestimonialsController
// below is a read-only cross-client *view*, not a second way to create
// one — /admin/testimonials' own "quick add" still routes through this
// same per-client create.) Mounted under the global 'api' prefix (see
// main.ts), so this resolves at /api/admin/clients/:clientId/testimonials.
@Controller('admin/clients/:clientId/testimonials')
export class ClientTestimonialsController {
  constructor(private readonly testimonials: TestimonialsService) {}

  @Get()
  findForClient(@Param('clientId', ParseUUIDPipe) clientId: string) {
    return this.testimonials.findForClient(clientId);
  }

  @Post()
  create(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Body() dto: CreateTestimonialDto,
  ) {
    return this.testimonials.create(clientId, dto);
  }
}

// Single-record admin operations, plus the cross-client list — doc §7's
// recap only shows the scoped list/create above, but an edit screen still
// needs to load, update, and delete one testimonial by its own id (not by
// client_id + id, since the id alone is already unique), and
// /admin/testimonials (the list page) needs every testimonial across every
// client, each with enough client/case-study context to render a useful
// row — see TestimonialsService.findAll. Resolves at
// /api/admin/testimonials and /api/admin/testimonials/:id.
@Controller('admin/testimonials')
export class TestimonialsController {
  constructor(private readonly testimonials: TestimonialsService) {}

  @Get()
  findAll() {
    return this.testimonials.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.testimonials.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTestimonialDto,
  ) {
    return this.testimonials.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.testimonials.remove(id);
  }
}

// Public reads — see doc §6/§7 (Home page carousel). No 'admin/' prefix:
// resolves at /api/testimonials. Published + featured only, unauthenticated.
// /work/[slug]'s testimonials come through
// GET /api/case-studies/:slug instead (see CaseStudiesService), not here.
@Controller('testimonials')
export class PublicTestimonialsController {
  constructor(private readonly testimonials: TestimonialsService) {}

  @Get()
  findFeatured(@Query('featured') featured?: string) {
    // `featured=true` is the only public query the doc defines (§7) — a
    // bare GET /api/testimonials with no query has nothing sensible to
    // return (there's no "all published testimonials" public surface),
    // so it's treated the same as featured=true rather than added as a
    // second, undocumented behavior.
    void featured;
    return this.testimonials.findFeaturedPublished();
  }
}
