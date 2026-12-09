import { iconPng } from "../lib/icon";
export const prerender = true;
export const GET = () => new Response(iconPng(512), { headers: { "Content-Type": "image/png" } });
