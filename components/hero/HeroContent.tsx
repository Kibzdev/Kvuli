import HeroSearch from "./HeroSearch";
import HeroTags from "./HeroTags";

export default function HeroContent() {
  return (
    <div className="flex flex-col justify-center gap-8">
      {/* Big Heading (3 rows naturally via max-width) */}
      <h1 className="max-w-xl text-4xl font-display font-semibold text-secondary leading-tight tracking-tight sm:text-5xl">
        Build{" "}
        <span className="underline decoration-dark decoration-4 underline-offset-8">
          Powerful{" "}
        </span>
        digital products faster, smarter,
        <br />
        and at {""}
        <span className="underline decoration-dark decoration-4 underline-offset-8">
          Scale
        </span>
      </h1>

      {/* Subtitle */}
      <p className="max-w-lg text-base bg-secondary px-4 rounded-lg py-4 text-grey-800">
        Explore dashboards, CRMs, ecommerce platforms, and custom software
        solutions designed for growth-focused teams.
      </p>

      {/* Search */}
      <HeroSearch />

      {/* Tags / Pills */}
      {/* <HeroTags /> */}
    </div>
  );
}
