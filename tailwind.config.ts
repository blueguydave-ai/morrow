import type { Config } from "tailwindcss";
export default { content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"], theme: { extend: { colors: { paper:"#F5F3EC", ink:"#20251F", moss:"#59664E", muted:"#777B70", line:"#DFDED5", amber:"#B47A3D" }, fontFamily: { serif:["Georgia","serif"], sans:["Arial","sans-serif"] } } }, plugins: [] } satisfies Config;
