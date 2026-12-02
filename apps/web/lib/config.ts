const config = {
    env: {
        apiEndpoint: process.env.NEXT_PUBLIC_API_ENDPOINT!,
        // The NestJS backend (apps/api) — see INFORMATION ARCHITECTURE.md §0:
        // "client-side mutations go through ... a typed API client hitting
        // the same REST routes." apps/api's CORS is already configured to
        // allow this origin (see apps/api CORS_ORIGIN).
        nestApiUrl: process.env.NEXT_PUBLIC_NEST_API_URL!,
        imagekit: {
            urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL!,
            publicKey: process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY!,
            privateKey: process.env.IMAGEKIT_PRIVATE_KEY!,
        },
        databaseUrl: process.env.DATABASE_URL!,  // ← underscore added
    },
};

export default config;