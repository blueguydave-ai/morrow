import { NextResponse } from "next/server";
export async function GET(){return NextResponse.json({ok:true,service:"morrow-web",timestamp:new Date().toISOString(),integrations:{dexscreener:"public-feed-adapter",gemini:"not-configured",supabase:"not-configured"}});}
