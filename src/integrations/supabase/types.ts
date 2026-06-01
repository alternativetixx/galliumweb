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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_activity_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      admin_ip_allowlist: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          ip: string
          label: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          ip: string
          label?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          ip?: string
          label?: string
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          title?: string
          type?: string
        }
        Relationships: []
      }
      admin_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          ip_address: string | null
          session_token: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          ip_address?: string | null
          session_token: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          session_token?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ai_chat_citations: {
        Row: {
          created_at: string
          id: string
          knowledge_id: string | null
          knowledge_title: string
          message_id: string
          source: string
        }
        Insert: {
          created_at?: string
          id?: string
          knowledge_id?: string | null
          knowledge_title?: string
          message_id: string
          source?: string
        }
        Update: {
          created_at?: string
          id?: string
          knowledge_id?: string | null
          knowledge_title?: string
          message_id?: string
          source?: string
        }
        Relationships: []
      }
      ai_chat_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          visitor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      ai_chat_feedback: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          message_id: string
          rating: number
          visitor_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          message_id: string
          rating: number
          visitor_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          message_id?: string
          rating?: number
          visitor_id?: string
        }
        Relationships: []
      }
      ai_chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_chat_shares: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          share_code: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          share_code: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          share_code?: string
        }
        Relationships: []
      }
      ai_page_cache: {
        Row: {
          content: string
          created_at: string
          id: string
          last_sync_at: string
          path: string
          title: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          last_sync_at?: string
          path: string
          title?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          last_sync_at?: string
          path?: string
          title?: string
        }
        Relationships: []
      }
      ai_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          key_value: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          key_value: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          key_value?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          content: string
          cover_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          published: boolean
          published_at: string | null
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          content?: string
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published?: boolean
          published_at?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published?: boolean
          published_at?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      bot_instances: {
        Row: {
          api_key: string
          avatar_url: string | null
          bot_id: string
          bot_name: string | null
          created_at: string
          extra_data: Json | null
          guild_count: number | null
          id: string
          last_ping: string | null
          member_count: number | null
          status: string
          updated_at: string
          websocket_latency_ms: number | null
        }
        Insert: {
          api_key: string
          avatar_url?: string | null
          bot_id?: string
          bot_name?: string | null
          created_at?: string
          extra_data?: Json | null
          guild_count?: number | null
          id?: string
          last_ping?: string | null
          member_count?: number | null
          status?: string
          updated_at?: string
          websocket_latency_ms?: number | null
        }
        Update: {
          api_key?: string
          avatar_url?: string | null
          bot_id?: string
          bot_name?: string | null
          created_at?: string
          extra_data?: Json | null
          guild_count?: number | null
          id?: string
          last_ping?: string | null
          member_count?: number | null
          status?: string
          updated_at?: string
          websocket_latency_ms?: number | null
        }
        Relationships: []
      }
      broadcast_schedule: {
        Row: {
          active: boolean
          created_at: string
          ends_at: string
          id: string
          message: string
          starts_at: string
          title: string
          variant: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          ends_at: string
          id?: string
          message?: string
          starts_at: string
          title: string
          variant?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          ends_at?: string
          id?: string
          message?: string
          starts_at?: string
          title?: string
          variant?: string
        }
        Relationships: []
      }
      changelog_entries: {
        Row: {
          case_id: string | null
          created_at: string
          description: string
          id: string
          release_date: string
          title: string
          updated_at: string
          version: string
        }
        Insert: {
          case_id?: string | null
          created_at?: string
          description?: string
          id?: string
          release_date?: string
          title: string
          updated_at?: string
          version: string
        }
        Update: {
          case_id?: string | null
          created_at?: string
          description?: string
          id?: string
          release_date?: string
          title?: string
          updated_at?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "changelog_entries_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "event_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      command_favorites: {
        Row: {
          command_id: string
          created_at: string
          id: string
          visitor_id: string
        }
        Insert: {
          command_id: string
          created_at?: string
          id?: string
          visitor_id: string
        }
        Update: {
          command_id?: string
          created_at?: string
          id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_favorites_command_id_fkey"
            columns: ["command_id"]
            isOneToOne: false
            referencedRelation: "commands"
            referencedColumns: ["id"]
          },
        ]
      }
      command_ratings: {
        Row: {
          command_id: string
          created_at: string
          id: string
          rating: number
          visitor_id: string
        }
        Insert: {
          command_id: string
          created_at?: string
          id?: string
          rating: number
          visitor_id: string
        }
        Update: {
          command_id?: string
          created_at?: string
          id?: string
          rating?: number
          visitor_id?: string
        }
        Relationships: []
      }
      commands: {
        Row: {
          category: string
          created_at: string
          description: string
          enabled: boolean
          id: string
          name: string
          sort_order: number
          updated_at: string
          usage: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
          usage?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
          usage?: string
        }
        Relationships: []
      }
      discord_webhooks: {
        Row: {
          created_at: string
          event_type: string | null
          id: string
          name: string
          updated_at: string
          webhook_url: string
        }
        Insert: {
          created_at?: string
          event_type?: string | null
          id?: string
          name: string
          updated_at?: string
          webhook_url: string
        }
        Update: {
          created_at?: string
          event_type?: string | null
          id?: string
          name?: string
          updated_at?: string
          webhook_url?: string
        }
        Relationships: []
      }
      downtime_incidents: {
        Row: {
          bot_id: string
          case_id: string | null
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          id: string
          reason: string | null
          resolved: boolean
          started_at: string
        }
        Insert: {
          bot_id?: string
          case_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          reason?: string | null
          resolved?: boolean
          started_at?: string
        }
        Update: {
          bot_id?: string
          case_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          reason?: string | null
          resolved?: boolean
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "downtime_incidents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "event_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      error_logs: {
        Row: {
          case_id: string | null
          created_at: string
          error_message: string
          error_stack: string | null
          id: string
          resolved: boolean | null
          severity: string | null
          source: string | null
        }
        Insert: {
          case_id?: string | null
          created_at?: string
          error_message: string
          error_stack?: string | null
          id?: string
          resolved?: boolean | null
          severity?: string | null
          source?: string | null
        }
        Update: {
          case_id?: string | null
          created_at?: string
          error_message?: string
          error_stack?: string | null
          id?: string
          resolved?: boolean | null
          severity?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "error_logs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "event_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      event_cases: {
        Row: {
          case_code: string
          created_at: string
          id: string
          internal_notes: string | null
          public_details: string | null
          source_record_id: string | null
          source_type: string
          status: string
          summary: string | null
          title: string
          updated_at: string
          webhook_description: string | null
          webhook_payload: Json
          webhook_sent: boolean
          webhook_sent_at: string | null
          webhook_title: string | null
        }
        Insert: {
          case_code: string
          created_at?: string
          id?: string
          internal_notes?: string | null
          public_details?: string | null
          source_record_id?: string | null
          source_type: string
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
          webhook_description?: string | null
          webhook_payload?: Json
          webhook_sent?: boolean
          webhook_sent_at?: string | null
          webhook_title?: string | null
        }
        Update: {
          case_code?: string
          created_at?: string
          id?: string
          internal_notes?: string | null
          public_details?: string | null
          source_record_id?: string | null
          source_type?: string
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
          webhook_description?: string | null
          webhook_payload?: Json
          webhook_sent?: boolean
          webhook_sent_at?: string | null
          webhook_title?: string | null
        }
        Relationships: []
      }
      external_health_checks: {
        Row: {
          case_id: string | null
          checked_at: string
          endpoint_url: string
          error_message: string | null
          id: string
          response_body: Json | null
          response_time_ms: number | null
          status: string
          status_code: number | null
        }
        Insert: {
          case_id?: string | null
          checked_at?: string
          endpoint_url: string
          error_message?: string | null
          id?: string
          response_body?: Json | null
          response_time_ms?: number | null
          status?: string
          status_code?: number | null
        }
        Update: {
          case_id?: string | null
          checked_at?: string
          endpoint_url?: string
          error_message?: string | null
          id?: string
          response_body?: Json | null
          response_time_ms?: number | null
          status?: string
          status_code?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "external_health_checks_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "event_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_entries: {
        Row: {
          answer: string
          created_at: string
          id: string
          question: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          answer: string
          created_at?: string
          id?: string
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          created_at: string
          description: string
          enabled: boolean
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      knowledge_base: {
        Row: {
          category: string
          content: string
          created_at: string
          enabled: boolean
          id: string
          source: string
          source_key: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          content?: string
          created_at?: string
          enabled?: boolean
          id?: string
          source?: string
          source_key?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          enabled?: boolean
          id?: string
          source?: string
          source_key?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      login_history: {
        Row: {
          created_at: string
          email: string
          id: string
          ip_address: string | null
          success: boolean
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      maintenance_windows: {
        Row: {
          created_at: string
          description: string | null
          ends_at: string
          id: string
          starts_at: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          ends_at: string
          id?: string
          starts_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          ends_at?: string
          id?: string
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_bookmarks: {
        Row: {
          created_at: string
          id: string
          path: string
          title: string
          visitor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          path: string
          title?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          title?: string
          visitor_id?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string
          id: string
          page_path: string
          view_count: number
          view_date: string
        }
        Insert: {
          created_at?: string
          id?: string
          page_path: string
          view_count?: number
          view_date?: string
        }
        Update: {
          created_at?: string
          id?: string
          page_path?: string
          view_count?: number
          view_date?: string
        }
        Relationships: []
      }
      report_settings: {
        Row: {
          created_at: string
          enabled: boolean
          hour_local: number
          id: string
          key: string
          last_run_at: string | null
          minute_local: number
          timezone: string
          updated_at: string
          weekday: number
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          hour_local?: number
          id?: string
          key: string
          last_run_at?: string | null
          minute_local?: number
          timezone?: string
          updated_at?: string
          weekday?: number
        }
        Update: {
          created_at?: string
          enabled?: boolean
          hour_local?: number
          id?: string
          key?: string
          last_run_at?: string | null
          minute_local?: number
          timezone?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      team_members: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          id: string
          name: string
          role: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          id?: string
          name: string
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          id?: string
          name?: string
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      uptime_records: {
        Row: {
          api_endpoint: string | null
          case_id: string | null
          checked_at: string
          created_at: string
          id: string
          response_time_ms: number | null
          status: string
        }
        Insert: {
          api_endpoint?: string | null
          case_id?: string | null
          checked_at?: string
          created_at?: string
          id?: string
          response_time_ms?: number | null
          status?: string
        }
        Update: {
          api_endpoint?: string | null
          case_id?: string | null
          checked_at?: string
          created_at?: string
          id?: string
          response_time_ms?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "uptime_records_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "event_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_send_log: {
        Row: {
          created_at: string
          destinations: number
          details: Json | null
          embed_title: string | null
          event_type: string
          failed: number
          id: string
          succeeded: number
        }
        Insert: {
          created_at?: string
          destinations?: number
          details?: Json | null
          embed_title?: string | null
          event_type: string
          failed?: number
          id?: string
          succeeded?: number
        }
        Update: {
          created_at?: string
          destinations?: number
          details?: Json | null
          embed_title?: string | null
          event_type?: string
          failed?: number
          id?: string
          succeeded?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      increment_page_view: { Args: { p_path: string }; Returns: undefined }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
