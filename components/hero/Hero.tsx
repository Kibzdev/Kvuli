import HeroContent from "./HeroContent";
import HeroVideo from "./HeroVideo";

export default function Hero() {
  return (
    <section className="relative bg-primary">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-24 lg:grid-cols-2">
        <HeroContent />
        <HeroVideo />
      </div>
    </section>
  );
}
