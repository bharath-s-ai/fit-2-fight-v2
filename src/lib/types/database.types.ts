export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      members: {
        Row: {
          id: string
          name: string
          mobile: string
          plan: string
          status: string
          join_date: string
          end_date: string
          start_date: string
          is_deleted: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          mobile: string
          plan: string
          status?: string
          join_date: string
          end_date: string
          start_date: string
          is_deleted?: boolean
          created_at?: string
        }
        Update: {
          name?: string
          mobile?: string
          plan?: string
          status?: string
          join_date?: string
          end_date?: string
          start_date?: string
          is_deleted?: boolean
        }
      }

      attendance: {
        Row: {
          id: string
          member_id: string
          date: string
          check_in: string | null
          check_out: string | null
        }
        Insert: {
          member_id: string
          date: string
          check_in?: string | null
          check_out?: string | null
        }
        Update: {
          check_in?: string | null
          check_out?: string | null
        }
      }

      payments: {
        Row: {
          id: string
          member_id: string
          amount: number
          date: string
          method: string
        }
        Insert: {
          member_id: string
          amount: number
          date: string
          method: string
        }
        Update: {
          amount?: number
          date?: string
          method?: string
        }
      }
    }
  }
}