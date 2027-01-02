// The public directory lives at the deployment base, not the domain root.
export const assetURL = (path: string) =>
  import.meta.env.BASE_URL + path.replace(/^\/+/, "");
