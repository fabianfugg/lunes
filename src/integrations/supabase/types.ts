export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      businesses: {
        Row: {
          created_at: string
          description: string | null
          id: string
          menu_url: string | null
          name: string
          owner_id: string | null
          phone: string | null
          tone: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          menu_url?: string | null
          name?: string
          owner_id?: string | null
          phone?: string | null
          tone?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          menu_url?: string | null
          name?: string
          owner_id?: string | null
          phone?: string | null
          tone?: string | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          business_id: string
          email: string | null
          id: string
          last_purchase: string | null
          last_purchase_at: string | null
          name: string
          notes: string | null
          phone: string | null
        }
        Insert: {
          business_id: string
          email?: string | null
          id?: string
          last_purchase?: string | null
          last_purchase_at?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
        }
        Update: {
          business_id?: string
          email?: string | null
          id?: string
          last_purchase?: string | null
          last_purchase_at?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      drop_targets: {
        Row: {
          call_consent_at: string | null
          call_error: string | null
          call_requested_at: string | null
          call_status: string | null
          conversation_id: string | null
          customer_id: string
          drop_id: string
          id: string
          message: string | null
          outcome: string | null
          sms_status: string | null
        }
        Insert: {
          call_consent_at?: string | null
          call_error?: string | null
          call_requested_at?: string | null
          call_status?: string | null
          conversation_id?: string | null
          customer_id: string
          drop_id: string
          id?: string
          message?: string | null
          outcome?: string | null
          sms_status?: string | null
        }
        Update: {
          call_consent_at?: string | null
          call_error?: string | null
          call_requested_at?: string | null
          call_status?: string | null
          conversation_id?: string | null
          customer_id?: string
          drop_id?: string
          id?: string
          message?: string | null
          outcome?: string | null
          sms_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drop_targets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drop_targets_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      drops: {
        Row: {
          business_id: string
          created_at: string
          id: string
          insight: string | null
          offer_text: string | null
          price: number | null
          product_ids: string[] | null
          status: string
          title: string | null
          week_of: string | null
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          insight?: string | null
          offer_text?: string | null
          price?: number | null
          product_ids?: string[] | null
          status?: string
          title?: string | null
          week_of?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          insight?: string | null
          offer_text?: string | null
          price?: number | null
          product_ids?: string[] | null
          status?: string
          title?: string | null
          week_of?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drops_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          business_id: string
          channel: string | null
          created_at: string
          customer_id: string | null
          drop_id: string | null
          id: string
          items: Json | null
          payment_link: string | null
          status: string
          total: number
        }
        Insert: {
          business_id: string
          channel?: string | null
          created_at?: string
          customer_id?: string | null
          drop_id?: string | null
          id?: string
          items?: Json | null
          payment_link?: string | null
          status?: string
          total?: number
        }
        Update: {
          business_id?: string
          channel?: string | null
          created_at?: string
          customer_id?: string | null
          drop_id?: string | null
          id?: string
          items?: Json | null
          payment_link?: string | null
          status?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "drops"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          business_id: string
          description: string | null
          id: string
          name: string
          price: number
        }
        Insert: {
          active?: boolean
          business_id: string
          description?: string | null
          id?: string
          name?: string
          price?: number
        }
        Update: {
          active?: boolean
          business_id?: string
          description?: string | null
          id?: string
          name?: string
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
