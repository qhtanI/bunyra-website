/** Repository subdirectory when deployed to GitHub Pages ("" locally and on a normal server). */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix a file from /public so it resolves under the deployment base path. */
export const asset = (path: string) => `${basePath}${path}`;

/** Inquiry API endpoint, or "" when the build has no server (static export). */
export const inquiryApi = process.env.NEXT_PUBLIC_INQUIRY_API ?? "/api/inquiry";
