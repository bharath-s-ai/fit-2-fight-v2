import { useState } from "react"
import { createClient } from "@/lib/supabase/client"

export interface Member {
  id: string
  name: string
  phone: string
  plan: string
  amount: number
  start_date: string
  end_date: string
  status: string
  is_deleted?: boolean
}

export function useMembers() {
  const supabase = createClient()

  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(false)

  // ================= FETCH =================
  const fetchMembers = async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from("members")
      .select("*")
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("FETCH MEMBERS ERROR:", error)
    }

    setMembers(data || [])
    setLoading(false)
  }

  // ================= ADD =================
  const addMember = async (payload: Partial<Member>) => {
    const { error } = await supabase.from("members").insert(payload)
    if (error) throw error
    await fetchMembers()
  }

  // ================= UPDATE =================
  const updateMember = async (id: string, payload: Partial<Member>) => {
    const { error } = await supabase
      .from("members")
      .update(payload)
      .eq("id", id)

    if (error) throw error
    await fetchMembers()
  }

  // ================= ARCHIVE =================
  const archiveMember = async (id: string) => {
    const { error } = await supabase
      .from("members")
      .update({ is_deleted: true })
      .eq("id", id)

    if (error) throw error
    await fetchMembers()
  }

  return {
    members,
    loading,
    fetchMembers,
    addMember,
    updateMember,
    archiveMember,
  }
}