export default function FooterSubscribe() {
  return (
    <div className="max-w-sm">
      <h4 className="mb-4 text-sm font-semibold">
        Stay in the loop
      </h4>
      <p className="mb-6 text-sm text-gray-600">
        Get product updates, insights, and resources straight to your inbox.
      </p>

      <form className="flex gap-2">
        <input
          type="email"
          placeholder="Email address"
          className="w-full rounded-md border px-4 py-2 text-sm outline-none focus:border-black"
        />
        <button
          type="submit"
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
        >
          Send
        </button>
      </form>
    </div>
  );
}
