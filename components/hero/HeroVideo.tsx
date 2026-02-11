export default function HeroVideo() {
  return (
    <div className="relative flex items-center justify-center">
      <div className="aspect-video w-full max-w-xl overflow-hidden rounded-2xl bg-black shadow-lg">
        <video
          className="h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
        >
          <source src="/videos/hero-demo.mp4" type="video/mp4" />
        </video>
      </div>
    </div>
  );
}
