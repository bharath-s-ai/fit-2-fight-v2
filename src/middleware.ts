import { NextRequest, NextResponse } from "next/server"
import { createMiddlewareClient } from "@/lib/supabase/middleware"

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient(req, res)

  await supabase.auth.getSession()

  return res
}

export const config = {
  matcher: ["/dashboard/:path*", "/members/:path*", "/attendance/:path*", "/payments/:path*", "/settings/:path*"],
}