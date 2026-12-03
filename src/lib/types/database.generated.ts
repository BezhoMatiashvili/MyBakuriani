// GENERATED FILE — do not edit by hand.
// Source of truth: supabase/migrations/*.sql applied to the live project.
// Regenerate: npm run types:gen   (see scripts/gen-database-types.sh)
// Hand-written overrides live in ./database.ts, never here.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17";
  };
  public: {
    Tables: {
      ads: {
        Row: {
          advertiser: string | null;
          banner_url: string | null;
          clicks_count: number;
          created_at: string;
          created_by: string | null;
          end_at: string;
          frequency_cap_per_day: number | null;
          id: string;
          placement: string;
          position: string;
          priority: number;
          sov_percent: number;
          start_at: string;
          status: string;
          title: string;
          url: string;
          views_count: number;
        };
        Insert: {
          advertiser?: string | null;
          banner_url?: string | null;
          clicks_count?: number;
          created_at?: string;
          created_by?: string | null;
          end_at: string;
          frequency_cap_per_day?: number | null;
          id?: string;
          placement?: string;
          position: string;
          priority?: number;
          sov_percent?: number;
          start_at: string;
          status?: string;
          title: string;
          url: string;
          views_count?: number;
        };
        Update: {
          advertiser?: string | null;
          banner_url?: string | null;
          clicks_count?: number;
          created_at?: string;
          created_by?: string | null;
          end_at?: string;
          frequency_cap_per_day?: number | null;
          id?: string;
          placement?: string;
          position?: string;
          priority?: number;
          sov_percent?: number;
          start_at?: string;
          status?: string;
          title?: string;
          url?: string;
          views_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "ads_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "ads_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ads_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      analytics_events: {
        Row: {
          city: string | null;
          country: string | null;
          created_at: string;
          device: string | null;
          entity_id: string | null;
          entity_type: string | null;
          id: string;
          name: string;
          page_type: string | null;
          path: string | null;
          session_id: string | null;
          source: string | null;
          user_id: string | null;
          visitor_id: string;
        };
        Insert: {
          city?: string | null;
          country?: string | null;
          created_at?: string;
          device?: string | null;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          name: string;
          page_type?: string | null;
          path?: string | null;
          session_id?: string | null;
          source?: string | null;
          user_id?: string | null;
          visitor_id: string;
        };
        Update: {
          city?: string | null;
          country?: string | null;
          created_at?: string;
          device?: string | null;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          name?: string;
          page_type?: string | null;
          path?: string | null;
          session_id?: string | null;
          source?: string | null;
          user_id?: string | null;
          visitor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "analytics_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "analytics_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "analytics_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          actor_id: string | null;
          actor_source: string;
          changed_fields: string[] | null;
          id: string;
          new_values: Json | null;
          occurred_at: string;
          old_values: Json | null;
          operation: string;
          property_id: string | null;
          record_id: string | null;
          service_id: string | null;
          subject_user_id: string | null;
          table_name: string;
        };
        Insert: {
          actor_id?: string | null;
          actor_source?: string;
          changed_fields?: string[] | null;
          id?: string;
          new_values?: Json | null;
          occurred_at?: string;
          old_values?: Json | null;
          operation: string;
          property_id?: string | null;
          record_id?: string | null;
          service_id?: string | null;
          subject_user_id?: string | null;
          table_name: string;
        };
        Update: {
          actor_id?: string | null;
          actor_source?: string;
          changed_fields?: string[] | null;
          id?: string;
          new_values?: Json | null;
          occurred_at?: string;
          old_values?: Json | null;
          operation?: string;
          property_id?: string | null;
          record_id?: string | null;
          service_id?: string | null;
          subject_user_id?: string | null;
          table_name?: string;
        };
        Relationships: [];
      };
      auth_sms_code_log: {
        Row: {
          created_at: string;
          hook_id: string;
          id: string;
          ip: string | null;
          kind: string;
          phone: string;
          provider_message_id: string | null;
          settled_at: string | null;
          status: string;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          hook_id: string;
          id?: string;
          ip?: string | null;
          kind: string;
          phone: string;
          provider_message_id?: string | null;
          settled_at?: string | null;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          hook_id?: string;
          id?: string;
          ip?: string | null;
          kind?: string;
          phone?: string;
          provider_message_id?: string | null;
          settled_at?: string | null;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      balances: {
        Row: {
          amount: number;
          sms_remaining: number;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          amount?: number;
          sms_remaining?: number;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          amount?: number;
          sms_remaining?: number;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "balances_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "balances_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "balances_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      banner_metrics_daily: {
        Row: {
          clicks: number;
          creative_id: string;
          day: string;
          impressions: number;
          opens: number;
          placement: string;
          reach: number;
          source: string;
          views: number;
        };
        Insert: {
          clicks?: number;
          creative_id: string;
          day: string;
          impressions?: number;
          opens?: number;
          placement: string;
          reach?: number;
          source: string;
          views?: number;
        };
        Update: {
          clicks?: number;
          creative_id?: string;
          day?: string;
          impressions?: number;
          opens?: number;
          placement?: string;
          reach?: number;
          source?: string;
          views?: number;
        };
        Relationships: [];
      };
      banner_slot_daily: {
        Row: {
          day: string;
          impressions: number;
          placement: string;
        };
        Insert: {
          day: string;
          impressions?: number;
          placement: string;
        };
        Update: {
          day?: string;
          impressions?: number;
          placement?: string;
        };
        Relationships: [];
      };
      blog_posts: {
        Row: {
          author_id: string | null;
          content: string;
          content_en: string | null;
          content_ru: string | null;
          created_at: string | null;
          excerpt: string | null;
          excerpt_en: string | null;
          excerpt_ru: string | null;
          id: string;
          image_url: string | null;
          published: boolean | null;
          published_at: string | null;
          slug: string;
          title: string;
          title_en: string | null;
          title_ru: string | null;
          video_poster_url: string | null;
          video_url: string | null;
        };
        Insert: {
          author_id?: string | null;
          content: string;
          content_en?: string | null;
          content_ru?: string | null;
          created_at?: string | null;
          excerpt?: string | null;
          excerpt_en?: string | null;
          excerpt_ru?: string | null;
          id?: string;
          image_url?: string | null;
          published?: boolean | null;
          published_at?: string | null;
          slug: string;
          title: string;
          title_en?: string | null;
          title_ru?: string | null;
          video_poster_url?: string | null;
          video_url?: string | null;
        };
        Update: {
          author_id?: string | null;
          content?: string;
          content_en?: string | null;
          content_ru?: string | null;
          created_at?: string | null;
          excerpt?: string | null;
          excerpt_en?: string | null;
          excerpt_ru?: string | null;
          id?: string;
          image_url?: string | null;
          published?: boolean | null;
          published_at?: string | null;
          slug?: string;
          title?: string;
          title_en?: string | null;
          title_ru?: string | null;
          video_poster_url?: string | null;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "blog_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "blog_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "blog_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: {
          check_in: string;
          check_out: string;
          created_at: string | null;
          currency: string | null;
          guest_id: string;
          guest_message: string | null;
          guests_count: number;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          owner_id: string;
          owner_response: string | null;
          property_id: string;
          status: Database["public"]["Enums"]["booking_status"] | null;
          total_price: number;
          updated_at: string | null;
        };
        Insert: {
          check_in: string;
          check_out: string;
          created_at?: string | null;
          currency?: string | null;
          guest_id: string;
          guest_message?: string | null;
          guests_count?: number;
          id?: string;
          marketing_consent?: boolean;
          marketing_consent_at?: string | null;
          owner_id: string;
          owner_response?: string | null;
          property_id: string;
          status?: Database["public"]["Enums"]["booking_status"] | null;
          total_price: number;
          updated_at?: string | null;
        };
        Update: {
          check_in?: string;
          check_out?: string;
          created_at?: string | null;
          currency?: string | null;
          guest_id?: string;
          guest_message?: string | null;
          guests_count?: number;
          id?: string;
          marketing_consent?: boolean;
          marketing_consent_at?: string | null;
          owner_id?: string;
          owner_response?: string | null;
          property_id?: string;
          status?: Database["public"]["Enums"]["booking_status"] | null;
          total_price?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "bookings_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "bookings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      broadcasts: {
        Row: {
          audience_filter: string;
          body: string;
          channel: string;
          id: string;
          recipient_count: number;
          sent_at: string;
          sent_by: string | null;
          severity: string;
          subject: string | null;
          target_roles: string[] | null;
          target_user_ids: string[] | null;
          title: string | null;
        };
        Insert: {
          audience_filter: string;
          body: string;
          channel: string;
          id?: string;
          recipient_count?: number;
          sent_at?: string;
          sent_by?: string | null;
          severity?: string;
          subject?: string | null;
          target_roles?: string[] | null;
          target_user_ids?: string[] | null;
          title?: string | null;
        };
        Update: {
          audience_filter?: string;
          body?: string;
          channel?: string;
          id?: string;
          recipient_count?: number;
          sent_at?: string;
          sent_by?: string | null;
          severity?: string;
          subject?: string | null;
          target_roles?: string[] | null;
          target_user_ids?: string[] | null;
          title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "broadcasts_sent_by_fkey";
            columns: ["sent_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "broadcasts_sent_by_fkey";
            columns: ["sent_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "broadcasts_sent_by_fkey";
            columns: ["sent_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_blocks: {
        Row: {
          booking_id: string | null;
          date: string;
          id: string;
          manual_price: number | null;
          property_id: string;
          status: Database["public"]["Enums"]["calendar_status"];
        };
        Insert: {
          booking_id?: string | null;
          date: string;
          id?: string;
          manual_price?: number | null;
          property_id: string;
          status?: Database["public"]["Enums"]["calendar_status"];
        };
        Update: {
          booking_id?: string | null;
          date?: string;
          id?: string;
          manual_price?: number | null;
          property_id?: string;
          status?: Database["public"]["Enums"]["calendar_status"];
        };
        Relationships: [
          {
            foreignKeyName: "calendar_blocks_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calendar_blocks_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      cleaner_manual_tasks: {
        Row: {
          address: string | null;
          cleaner_id: string;
          cleaning_type: string;
          client_name: string;
          client_phone: string | null;
          completed_at: string | null;
          created_at: string;
          id: string;
          notes: string | null;
          price: number | null;
          scheduled_at: string;
          started_at: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          cleaner_id: string;
          cleaning_type?: string;
          client_name: string;
          client_phone?: string | null;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          price?: number | null;
          scheduled_at: string;
          started_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          cleaner_id?: string;
          cleaning_type?: string;
          client_name?: string;
          client_phone?: string | null;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          price?: number | null;
          scheduled_at?: string;
          started_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cleaner_manual_tasks_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "cleaner_manual_tasks_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaner_manual_tasks_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cleaner_profiles: {
        Row: {
          address: string | null;
          created_at: string;
          first_name: string | null;
          id: string;
          is_online: boolean;
          last_name: string | null;
          personal_number: string | null;
          phone: string | null;
          updated_at: string;
          whatsapp: string | null;
        };
        Insert: {
          address?: string | null;
          created_at?: string;
          first_name?: string | null;
          id: string;
          is_online?: boolean;
          last_name?: string | null;
          personal_number?: string | null;
          phone?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Update: {
          address?: string | null;
          created_at?: string;
          first_name?: string | null;
          id?: string;
          is_online?: boolean;
          last_name?: string | null;
          personal_number?: string | null;
          phone?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "cleaner_profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "cleaner_profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaner_profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cleaning_tasks: {
        Row: {
          address: string | null;
          cleaner_id: string | null;
          cleaner_service_id: string | null;
          cleaning_type: string;
          completed_at: string | null;
          created_at: string | null;
          id: string;
          notes: string | null;
          owner_id: string;
          price: number | null;
          price_unit: string | null;
          property_id: string | null;
          scheduled_at: string;
          service_title: string | null;
          started_at: string | null;
          status: string;
        };
        Insert: {
          address?: string | null;
          cleaner_id?: string | null;
          cleaner_service_id?: string | null;
          cleaning_type: string;
          completed_at?: string | null;
          created_at?: string | null;
          id?: string;
          notes?: string | null;
          owner_id: string;
          price?: number | null;
          price_unit?: string | null;
          property_id?: string | null;
          scheduled_at: string;
          service_title?: string | null;
          started_at?: string | null;
          status?: string;
        };
        Update: {
          address?: string | null;
          cleaner_id?: string | null;
          cleaner_service_id?: string | null;
          cleaning_type?: string;
          completed_at?: string | null;
          created_at?: string | null;
          id?: string;
          notes?: string | null;
          owner_id?: string;
          price?: number | null;
          price_unit?: string | null;
          property_id?: string | null;
          scheduled_at?: string;
          service_title?: string | null;
          started_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cleaning_tasks_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "cleaning_tasks_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaning_tasks_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaning_tasks_cleaner_service_id_fkey";
            columns: ["cleaner_service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaning_tasks_cleaner_service_id_fkey";
            columns: ["cleaner_service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaning_tasks_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "cleaning_tasks_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaning_tasks_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaning_tasks_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cleaning_tasks_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_events: {
        Row: {
          channel: Database["public"]["Enums"]["contact_channel"];
          created_at: string;
          expires_at: string;
          id: string;
          owner_id: string;
          property_id: string | null;
          service_id: string | null;
          sms_sent_count: number;
          visitor_id: string;
          visitor_phone: string | null;
        };
        Insert: {
          channel: Database["public"]["Enums"]["contact_channel"];
          created_at?: string;
          expires_at?: string;
          id?: string;
          owner_id: string;
          property_id?: string | null;
          service_id?: string | null;
          sms_sent_count?: number;
          visitor_id: string;
          visitor_phone?: string | null;
        };
        Update: {
          channel?: Database["public"]["Enums"]["contact_channel"];
          created_at?: string;
          expires_at?: string;
          id?: string;
          owner_id?: string;
          property_id?: string | null;
          service_id?: string | null;
          sms_sent_count?: number;
          visitor_id?: string;
          visitor_phone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "contact_events_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "contact_events_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_visitor_id_fkey";
            columns: ["visitor_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "contact_events_visitor_id_fkey";
            columns: ["visitor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_visitor_id_fkey";
            columns: ["visitor_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_reveal_events: {
        Row: {
          account_id: string | null;
          channel: string | null;
          client_ip: string | null;
          created_at: string;
          device_id: string | null;
          id: string;
          listing_id: string;
          listing_type: string;
        };
        Insert: {
          account_id?: string | null;
          channel?: string | null;
          client_ip?: string | null;
          created_at?: string;
          device_id?: string | null;
          id?: string;
          listing_id: string;
          listing_type: string;
        };
        Update: {
          account_id?: string | null;
          channel?: string | null;
          client_ip?: string | null;
          created_at?: string;
          device_id?: string | null;
          id?: string;
          listing_id?: string;
          listing_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contact_reveal_events_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "contact_reveal_events_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_reveal_events_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      content_change_requests: {
        Row: {
          before_snapshot: Json;
          created_at: string;
          field_diff: Json;
          id: string;
          payment_error: string | null;
          pricing_package_id: string | null;
          proposed_values: Json;
          quoted_amount_gel: number | null;
          quoted_duration_hours: number | null;
          rejection_reason: string | null;
          request_kind: string;
          request_metadata: Json;
          requester_id: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: string;
          target_id: string;
          target_menu_item_id: string | null;
          target_type: string;
          updated_at: string;
          withdrawn_at: string | null;
        };
        Insert: {
          before_snapshot: Json;
          created_at?: string;
          field_diff: Json;
          id?: string;
          payment_error?: string | null;
          pricing_package_id?: string | null;
          proposed_values: Json;
          quoted_amount_gel?: number | null;
          quoted_duration_hours?: number | null;
          rejection_reason?: string | null;
          request_kind?: string;
          request_metadata?: Json;
          requester_id: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          target_id: string;
          target_menu_item_id?: string | null;
          target_type: string;
          updated_at?: string;
          withdrawn_at?: string | null;
        };
        Update: {
          before_snapshot?: Json;
          created_at?: string;
          field_diff?: Json;
          id?: string;
          payment_error?: string | null;
          pricing_package_id?: string | null;
          proposed_values?: Json;
          quoted_amount_gel?: number | null;
          quoted_duration_hours?: number | null;
          rejection_reason?: string | null;
          request_kind?: string;
          request_metadata?: Json;
          requester_id?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          target_id?: string;
          target_menu_item_id?: string | null;
          target_type?: string;
          updated_at?: string;
          withdrawn_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "content_change_requests_pricing_package_id_fkey";
            columns: ["pricing_package_id"];
            isOneToOne: false;
            referencedRelation: "pricing_packages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_change_requests_requester_id_fkey";
            columns: ["requester_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "content_change_requests_requester_id_fkey";
            columns: ["requester_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_change_requests_requester_id_fkey";
            columns: ["requester_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_change_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "content_change_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_change_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_change_requests_target_menu_item_id_fkey";
            columns: ["target_menu_item_id"];
            isOneToOne: false;
            referencedRelation: "public_service_menu_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_change_requests_target_menu_item_id_fkey";
            columns: ["target_menu_item_id"];
            isOneToOne: false;
            referencedRelation: "service_menu_items";
            referencedColumns: ["id"];
          },
        ];
      };
      email_marketing_sync: {
        Row: {
          attempts: number;
          claim_token: string | null;
          claimed_at: string | null;
          email: string | null;
          last_error: string | null;
          requested_at: string;
          subscribed: boolean;
          synced_at: string | null;
          user_id: string;
        };
        Insert: {
          attempts?: number;
          claim_token?: string | null;
          claimed_at?: string | null;
          email?: string | null;
          last_error?: string | null;
          requested_at?: string;
          subscribed: boolean;
          synced_at?: string | null;
          user_id: string;
        };
        Update: {
          attempts?: number;
          claim_token?: string | null;
          claimed_at?: string | null;
          email?: string | null;
          last_error?: string | null;
          requested_at?: string;
          subscribed?: boolean;
          synced_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      email_outbound: {
        Row: {
          action_url: string | null;
          attempts: number;
          body: string | null;
          claim_token: string | null;
          claimed_at: string | null;
          created_at: string;
          dashboard_scope: string | null;
          id: string;
          last_error: string | null;
          next_attempt_at: string;
          notification_id: string | null;
          notification_type: string;
          provider_message_id: string | null;
          sent_at: string | null;
          status: string;
          subject: string;
          to_email: string;
          user_id: string;
        };
        Insert: {
          action_url?: string | null;
          attempts?: number;
          body?: string | null;
          claim_token?: string | null;
          claimed_at?: string | null;
          created_at?: string;
          dashboard_scope?: string | null;
          id?: string;
          last_error?: string | null;
          next_attempt_at?: string;
          notification_id?: string | null;
          notification_type: string;
          provider_message_id?: string | null;
          sent_at?: string | null;
          status?: string;
          subject: string;
          to_email: string;
          user_id: string;
        };
        Update: {
          action_url?: string | null;
          attempts?: number;
          body?: string | null;
          claim_token?: string | null;
          claimed_at?: string | null;
          created_at?: string;
          dashboard_scope?: string | null;
          id?: string;
          last_error?: string | null;
          next_attempt_at?: string;
          notification_id?: string | null;
          notification_type?: string;
          provider_message_id?: string | null;
          sent_at?: string | null;
          status?: string;
          subject?: string;
          to_email?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "email_outbound_notification_id_fkey";
            columns: ["notification_id"];
            isOneToOne: true;
            referencedRelation: "notifications";
            referencedColumns: ["id"];
          },
        ];
      };
      email_suppressions: {
        Row: {
          created_at: string;
          detail: Json | null;
          email: string;
          provider: string | null;
          reason: string;
        };
        Insert: {
          created_at?: string;
          detail?: Json | null;
          email: string;
          provider?: string | null;
          reason: string;
        };
        Update: {
          created_at?: string;
          detail?: Json | null;
          email?: string;
          provider?: string | null;
          reason?: string;
        };
        Relationships: [];
      };
      favorites: {
        Row: {
          created_at: string;
          id: string;
          property_id: string | null;
          service_id: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          property_id?: string | null;
          service_id?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          property_id?: string | null;
          service_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorites_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      finance_documents: {
        Row: {
          amount: number | null;
          byte_size: number;
          content_type: string;
          counterparty: string | null;
          created_at: string;
          doc_type: string;
          document_date: string | null;
          document_no: number;
          document_number: string | null;
          entry_id: string | null;
          expense_id: string | null;
          file_name: string;
          id: string;
          invoice_id: string | null;
          payment_id: string | null;
          refund_id: string | null;
          sha256: string;
          status: string;
          storage_path: string;
          title: string;
          uploaded_by: string | null;
          void_reason: string | null;
          voided_at: string | null;
          voided_by: string | null;
        };
        Insert: {
          amount?: number | null;
          byte_size: number;
          content_type: string;
          counterparty?: string | null;
          created_at?: string;
          doc_type: string;
          document_date?: string | null;
          document_no?: never;
          document_number?: string | null;
          entry_id?: string | null;
          expense_id?: string | null;
          file_name: string;
          id?: string;
          invoice_id?: string | null;
          payment_id?: string | null;
          refund_id?: string | null;
          sha256: string;
          status?: string;
          storage_path: string;
          title: string;
          uploaded_by?: string | null;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Update: {
          amount?: number | null;
          byte_size?: number;
          content_type?: string;
          counterparty?: string | null;
          created_at?: string;
          doc_type?: string;
          document_date?: string | null;
          document_no?: never;
          document_number?: string | null;
          entry_id?: string | null;
          expense_id?: string | null;
          file_name?: string;
          id?: string;
          invoice_id?: string | null;
          payment_id?: string | null;
          refund_id?: string | null;
          sha256?: string;
          status?: string;
          storage_path?: string;
          title?: string;
          uploaded_by?: string | null;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "finance_documents_entry_id_fkey";
            columns: ["entry_id"];
            isOneToOne: false;
            referencedRelation: "finance_entries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_expense_id_fkey";
            columns: ["expense_id"];
            isOneToOne: false;
            referencedRelation: "finance_expenses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "finance_invoices_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_refund_id_fkey";
            columns: ["refund_id"];
            isOneToOne: false;
            referencedRelation: "payment_refunds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "finance_documents_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_voided_by_fkey";
            columns: ["voided_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "finance_documents_voided_by_fkey";
            columns: ["voided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_documents_voided_by_fkey";
            columns: ["voided_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      finance_entries: {
        Row: {
          amount: number;
          created_at: string;
          created_by: string | null;
          entry_no: number;
          id: string;
          invoice_id: string | null;
          kind: string;
          note: string | null;
          occurred_at: string;
          original_entry_id: string | null;
          owner_amount: number;
          owner_id: string | null;
          owner_name: string | null;
          payer_id: string | null;
          payer_name: string | null;
          payer_tax_id: string | null;
          payment_method: string | null;
          property_id: string | null;
          provider_name: string | null;
          reference: string | null;
          revenue_type: string | null;
          reverses_id: string | null;
          service_id: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          created_by?: string | null;
          entry_no?: never;
          id?: string;
          invoice_id?: string | null;
          kind: string;
          note?: string | null;
          occurred_at: string;
          original_entry_id?: string | null;
          owner_amount?: number;
          owner_id?: string | null;
          owner_name?: string | null;
          payer_id?: string | null;
          payer_name?: string | null;
          payer_tax_id?: string | null;
          payment_method?: string | null;
          property_id?: string | null;
          provider_name?: string | null;
          reference?: string | null;
          revenue_type?: string | null;
          reverses_id?: string | null;
          service_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          created_by?: string | null;
          entry_no?: never;
          id?: string;
          invoice_id?: string | null;
          kind?: string;
          note?: string | null;
          occurred_at?: string;
          original_entry_id?: string | null;
          owner_amount?: number;
          owner_id?: string | null;
          owner_name?: string | null;
          payer_id?: string | null;
          payer_name?: string | null;
          payer_tax_id?: string | null;
          payment_method?: string | null;
          property_id?: string | null;
          provider_name?: string | null;
          reference?: string | null;
          revenue_type?: string | null;
          reverses_id?: string | null;
          service_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "finance_entries_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "finance_entries_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "finance_invoices_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_original_entry_id_fkey";
            columns: ["original_entry_id"];
            isOneToOne: false;
            referencedRelation: "finance_entries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "finance_entries_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "finance_entries_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_reverses_id_fkey";
            columns: ["reverses_id"];
            isOneToOne: true;
            referencedRelation: "finance_entries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_entries_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      finance_expenses: {
        Row: {
          amount: number;
          category: string;
          created_at: string;
          created_by: string | null;
          document_number: string | null;
          expense_date: string;
          expense_no: number;
          id: string;
          kind: string;
          note: string | null;
          payment_method: string;
          reverses_id: string | null;
          supplier_name: string;
          supplier_tax_id: string | null;
          vat_amount: number;
        };
        Insert: {
          amount: number;
          category: string;
          created_at?: string;
          created_by?: string | null;
          document_number?: string | null;
          expense_date: string;
          expense_no?: never;
          id?: string;
          kind?: string;
          note?: string | null;
          payment_method: string;
          reverses_id?: string | null;
          supplier_name: string;
          supplier_tax_id?: string | null;
          vat_amount?: number;
        };
        Update: {
          amount?: number;
          category?: string;
          created_at?: string;
          created_by?: string | null;
          document_number?: string | null;
          expense_date?: string;
          expense_no?: never;
          id?: string;
          kind?: string;
          note?: string | null;
          payment_method?: string;
          reverses_id?: string | null;
          supplier_name?: string;
          supplier_tax_id?: string | null;
          vat_amount?: number;
        };
        Relationships: [
          {
            foreignKeyName: "finance_expenses_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "finance_expenses_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_expenses_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_expenses_reverses_id_fkey";
            columns: ["reverses_id"];
            isOneToOne: true;
            referencedRelation: "finance_expenses";
            referencedColumns: ["id"];
          },
        ];
      };
      finance_settings: {
        Row: {
          bank_iban: string | null;
          bank_name: string | null;
          bank_swift: string | null;
          email: string | null;
          id: boolean;
          invoice_due_days: number;
          invoice_prefix: string;
          invoice_terms: string | null;
          legal_address: string | null;
          legal_name: string | null;
          phone: string | null;
          small_business_high_rate: number;
          small_business_rate: number;
          small_business_threshold: number;
          sms_low_balance_notified_at: string | null;
          sms_low_balance_units: number;
          tax_id: string | null;
          threshold_warning_percent: number;
          updated_at: string;
          updated_by: string | null;
          vat_rate: number;
          vat_registered: boolean;
          vat_threshold: number;
        };
        Insert: {
          bank_iban?: string | null;
          bank_name?: string | null;
          bank_swift?: string | null;
          email?: string | null;
          id?: boolean;
          invoice_due_days?: number;
          invoice_prefix?: string;
          invoice_terms?: string | null;
          legal_address?: string | null;
          legal_name?: string | null;
          phone?: string | null;
          small_business_high_rate?: number;
          small_business_rate?: number;
          small_business_threshold?: number;
          sms_low_balance_notified_at?: string | null;
          sms_low_balance_units?: number;
          tax_id?: string | null;
          threshold_warning_percent?: number;
          updated_at?: string;
          updated_by?: string | null;
          vat_rate?: number;
          vat_registered?: boolean;
          vat_threshold?: number;
        };
        Update: {
          bank_iban?: string | null;
          bank_name?: string | null;
          bank_swift?: string | null;
          email?: string | null;
          id?: boolean;
          invoice_due_days?: number;
          invoice_prefix?: string;
          invoice_terms?: string | null;
          legal_address?: string | null;
          legal_name?: string | null;
          phone?: string | null;
          small_business_high_rate?: number;
          small_business_rate?: number;
          small_business_threshold?: number;
          sms_low_balance_notified_at?: string | null;
          sms_low_balance_units?: number;
          tax_id?: string | null;
          threshold_warning_percent?: number;
          updated_at?: string;
          updated_by?: string | null;
          vat_rate?: number;
          vat_registered?: boolean;
          vat_threshold?: number;
        };
        Relationships: [
          {
            foreignKeyName: "finance_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "finance_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finance_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      free_period_grants: {
        Row: {
          created_at: string;
          free_period_id: string;
          granted_expires_at: string;
          id: string;
          property_id: string | null;
          service_id: string | null;
          subscription_id: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          free_period_id: string;
          granted_expires_at: string;
          id?: string;
          property_id?: string | null;
          service_id?: string | null;
          subscription_id?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          free_period_id?: string;
          granted_expires_at?: string;
          id?: string;
          property_id?: string | null;
          service_id?: string | null;
          subscription_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "free_period_grants_free_period_id_fkey";
            columns: ["free_period_id"];
            isOneToOne: false;
            referencedRelation: "free_periods";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_period_grants_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_period_grants_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_period_grants_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_period_grants_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_period_grants_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["coverage_id"];
          },
          {
            foreignKeyName: "free_period_grants_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["current_id"];
          },
          {
            foreignKeyName: "free_period_grants_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["next_id"];
          },
          {
            foreignKeyName: "free_period_grants_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["pending_id"];
          },
          {
            foreignKeyName: "free_period_grants_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "user_subscriptions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_period_grants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "free_period_grants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_period_grants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      free_periods: {
        Row: {
          benefit: string;
          benefit_ends_at: string;
          created_at: string;
          created_by: string | null;
          id: string;
          is_active: boolean;
          max_listings: number | null;
          name: string;
          registration_ends_at: string;
          registration_starts_at: string;
          roles: Database["public"]["Enums"]["user_role"][];
          updated_at: string;
        };
        Insert: {
          benefit: string;
          benefit_ends_at: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_active?: boolean;
          max_listings?: number | null;
          name: string;
          registration_ends_at: string;
          registration_starts_at: string;
          roles: Database["public"]["Enums"]["user_role"][];
          updated_at?: string;
        };
        Update: {
          benefit?: string;
          benefit_ends_at?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_active?: boolean;
          max_listings?: number | null;
          name?: string;
          registration_ends_at?: string;
          registration_starts_at?: string;
          roles?: Database["public"]["Enums"]["user_role"][];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "free_periods_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "free_periods_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "free_periods_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      invoice_counters: {
        Row: {
          last_number: number;
          year: number;
        };
        Insert: {
          last_number?: number;
          year: number;
        };
        Update: {
          last_number?: number;
          year?: number;
        };
        Relationships: [];
      };
      invoice_templates: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          payload: Json;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          payload: Json;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          payload?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_templates_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "invoice_templates_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoice_templates_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          cancel_reason: string | null;
          cancelled_at: string | null;
          created_at: string;
          created_by: string | null;
          discount_amount: number;
          due_date: string | null;
          duplicated_from: string | null;
          id: string;
          invoice_number: string | null;
          issue_date: string | null;
          issued_at: string | null;
          issuer: Json | null;
          items: Json;
          last_sent_to: string | null;
          notes: string | null;
          number_seq: number | null;
          number_year: number | null;
          payment_id: string | null;
          payment_method: string | null;
          recipient_address: string | null;
          recipient_email: string | null;
          recipient_name: string;
          recipient_phone: string | null;
          recipient_profile_id: string | null;
          recipient_tax_id: string | null;
          recipient_type: string;
          related_reference: string | null;
          sent_at: string | null;
          sent_count: number;
          share_expires_at: string | null;
          share_token_hash: string | null;
          status: string;
          subtotal: number;
          terms: string | null;
          total: number;
          updated_at: string;
          vat_amount: number;
          vat_rate: number | null;
        };
        Insert: {
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          discount_amount?: number;
          due_date?: string | null;
          duplicated_from?: string | null;
          id?: string;
          invoice_number?: string | null;
          issue_date?: string | null;
          issued_at?: string | null;
          issuer?: Json | null;
          items?: Json;
          last_sent_to?: string | null;
          notes?: string | null;
          number_seq?: number | null;
          number_year?: number | null;
          payment_id?: string | null;
          payment_method?: string | null;
          recipient_address?: string | null;
          recipient_email?: string | null;
          recipient_name: string;
          recipient_phone?: string | null;
          recipient_profile_id?: string | null;
          recipient_tax_id?: string | null;
          recipient_type?: string;
          related_reference?: string | null;
          sent_at?: string | null;
          sent_count?: number;
          share_expires_at?: string | null;
          share_token_hash?: string | null;
          status?: string;
          subtotal?: number;
          terms?: string | null;
          total?: number;
          updated_at?: string;
          vat_amount?: number;
          vat_rate?: number | null;
        };
        Update: {
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          discount_amount?: number;
          due_date?: string | null;
          duplicated_from?: string | null;
          id?: string;
          invoice_number?: string | null;
          issue_date?: string | null;
          issued_at?: string | null;
          issuer?: Json | null;
          items?: Json;
          last_sent_to?: string | null;
          notes?: string | null;
          number_seq?: number | null;
          number_year?: number | null;
          payment_id?: string | null;
          payment_method?: string | null;
          recipient_address?: string | null;
          recipient_email?: string | null;
          recipient_name?: string;
          recipient_phone?: string | null;
          recipient_profile_id?: string | null;
          recipient_tax_id?: string | null;
          recipient_type?: string;
          related_reference?: string | null;
          sent_at?: string | null;
          sent_count?: number;
          share_expires_at?: string | null;
          share_token_hash?: string | null;
          status?: string;
          subtotal?: number;
          terms?: string | null;
          total?: number;
          updated_at?: string;
          vat_amount?: number;
          vat_rate?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "invoices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_duplicated_from_fkey";
            columns: ["duplicated_from"];
            isOneToOne: false;
            referencedRelation: "finance_invoices_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_duplicated_from_fkey";
            columns: ["duplicated_from"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: true;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_recipient_profile_id_fkey";
            columns: ["recipient_profile_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "invoices_recipient_profile_id_fkey";
            columns: ["recipient_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_recipient_profile_id_fkey";
            columns: ["recipient_profile_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      job_applications: {
        Row: {
          applicant_user_id: string | null;
          birth_date: string | null;
          created_at: string;
          current_location: string | null;
          cv_path: string | null;
          desired_salary: number | null;
          full_name: string;
          has_experience: boolean;
          has_health_certificate: boolean;
          id: string;
          is_non_smoker: boolean;
          languages: string[];
          last_workplace: string | null;
          needs_housing: boolean;
          phone: string;
          service_id: string;
          status: string;
        };
        Insert: {
          applicant_user_id?: string | null;
          birth_date?: string | null;
          created_at?: string;
          current_location?: string | null;
          cv_path?: string | null;
          desired_salary?: number | null;
          full_name: string;
          has_experience?: boolean;
          has_health_certificate?: boolean;
          id?: string;
          is_non_smoker?: boolean;
          languages?: string[];
          last_workplace?: string | null;
          needs_housing?: boolean;
          phone: string;
          service_id: string;
          status?: string;
        };
        Update: {
          applicant_user_id?: string | null;
          birth_date?: string | null;
          created_at?: string;
          current_location?: string | null;
          cv_path?: string | null;
          desired_salary?: number | null;
          full_name?: string;
          has_experience?: boolean;
          has_health_certificate?: boolean;
          id?: string;
          is_non_smoker?: boolean;
          languages?: string[];
          last_workplace?: string | null;
          needs_housing?: boolean;
          phone?: string;
          service_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_applications_applicant_user_id_fkey";
            columns: ["applicant_user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "job_applications_applicant_user_id_fkey";
            columns: ["applicant_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_applications_applicant_user_id_fkey";
            columns: ["applicant_user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_applications_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_applications_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      landing_banners: {
        Row: {
          active: boolean;
          body: string | null;
          created_at: string;
          created_by: string | null;
          cta_href: string | null;
          cta_label: string | null;
          end_at: string | null;
          id: string;
          image_url: string | null;
          kind: Database["public"]["Enums"]["landing_banner_kind"];
          placement: string;
          sort_order: number;
          start_at: string | null;
          title: string;
          tone: string;
          updated_at: string;
          video_poster_url: string | null;
          video_url: string | null;
        };
        Insert: {
          active?: boolean;
          body?: string | null;
          created_at?: string;
          created_by?: string | null;
          cta_href?: string | null;
          cta_label?: string | null;
          end_at?: string | null;
          id?: string;
          image_url?: string | null;
          kind: Database["public"]["Enums"]["landing_banner_kind"];
          placement?: string;
          sort_order?: number;
          start_at?: string | null;
          title: string;
          tone?: string;
          updated_at?: string;
          video_poster_url?: string | null;
          video_url?: string | null;
        };
        Update: {
          active?: boolean;
          body?: string | null;
          created_at?: string;
          created_by?: string | null;
          cta_href?: string | null;
          cta_label?: string | null;
          end_at?: string | null;
          id?: string;
          image_url?: string | null;
          kind?: Database["public"]["Enums"]["landing_banner_kind"];
          placement?: string;
          sort_order?: number;
          start_at?: string | null;
          title?: string;
          tone?: string;
          updated_at?: string;
          video_poster_url?: string | null;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "landing_banners_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "landing_banners_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "landing_banners_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          budget_max: number | null;
          budget_min: number | null;
          client_name: string;
          client_phone: string | null;
          created_at: string;
          currency: string;
          desired_location: string | null;
          id: string;
          interest_type: string | null;
          next_action_at: string | null;
          note: string | null;
          organization_id: string | null;
          owner_id: string;
          priority: Database["public"]["Enums"]["lead_priority"];
          property_id: string | null;
          source: Database["public"]["Enums"]["lead_source"] | null;
          stage: Database["public"]["Enums"]["lead_stage"];
          updated_at: string;
        };
        Insert: {
          budget_max?: number | null;
          budget_min?: number | null;
          client_name: string;
          client_phone?: string | null;
          created_at?: string;
          currency?: string;
          desired_location?: string | null;
          id?: string;
          interest_type?: string | null;
          next_action_at?: string | null;
          note?: string | null;
          organization_id?: string | null;
          owner_id: string;
          priority?: Database["public"]["Enums"]["lead_priority"];
          property_id?: string | null;
          source?: Database["public"]["Enums"]["lead_source"] | null;
          stage?: Database["public"]["Enums"]["lead_stage"];
          updated_at?: string;
        };
        Update: {
          budget_max?: number | null;
          budget_min?: number | null;
          client_name?: string;
          client_phone?: string | null;
          created_at?: string;
          currency?: string;
          desired_location?: string | null;
          id?: string;
          interest_type?: string | null;
          next_action_at?: string | null;
          note?: string | null;
          organization_id?: string | null;
          owner_id?: string;
          priority?: Database["public"]["Enums"]["lead_priority"];
          property_id?: string | null;
          source?: Database["public"]["Enums"]["lead_source"] | null;
          stage?: Database["public"]["Enums"]["lead_stage"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leads_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "admin_company_plans_v";
            referencedColumns: ["organization_id"];
          },
          {
            foreignKeyName: "leads_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "public_organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "leads_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_view_events: {
        Row: {
          client_ip: string | null;
          created_at: string;
          id: string;
          listing_id: string;
          listing_type: string;
        };
        Insert: {
          client_ip?: string | null;
          created_at?: string;
          id?: string;
          listing_id: string;
          listing_type: string;
        };
        Update: {
          client_ip?: string | null;
          created_at?: string;
          id?: string;
          listing_id?: string;
          listing_type?: string;
        };
        Relationships: [];
      };
      manual_booking_review_tokens: {
        Row: {
          created_at: string;
          expires_at: string;
          manual_booking_id: string;
          token_hash: string;
          used_at: string | null;
        };
        Insert: {
          created_at?: string;
          expires_at: string;
          manual_booking_id: string;
          token_hash: string;
          used_at?: string | null;
        };
        Update: {
          created_at?: string;
          expires_at?: string;
          manual_booking_id?: string;
          token_hash?: string;
          used_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "manual_booking_review_tokens_manual_booking_id_fkey";
            columns: ["manual_booking_id"];
            isOneToOne: true;
            referencedRelation: "manual_bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      manual_booking_sms_consent_events: {
        Row: {
          action: string;
          channel: string;
          consent_id: string;
          id: number;
          manual_booking_id: string;
          occurred_at: string;
          owner_id: string;
          previous_status: string | null;
          property_id: string | null;
          source: string;
          text_version: string;
        };
        Insert: {
          action: string;
          channel?: string;
          consent_id: string;
          id?: never;
          manual_booking_id: string;
          occurred_at?: string;
          owner_id: string;
          previous_status?: string | null;
          property_id?: string | null;
          source: string;
          text_version: string;
        };
        Update: {
          action?: string;
          channel?: string;
          consent_id?: string;
          id?: never;
          manual_booking_id?: string;
          occurred_at?: string;
          owner_id?: string;
          previous_status?: string | null;
          property_id?: string | null;
          source?: string;
          text_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "manual_booking_sms_consent_events_consent_id_fkey";
            columns: ["consent_id"];
            isOneToOne: false;
            referencedRelation: "manual_booking_sms_consents";
            referencedColumns: ["id"];
          },
        ];
      };
      manual_booking_sms_consents: {
        Row: {
          accepted_at: string | null;
          consent_version: string;
          created_at: string;
          declined_at: string | null;
          id: string;
          manual_booking_id: string;
          owner_id: string;
          phone_snapshot: string | null;
          revoked_at: string | null;
          status: string;
          token_hash: string | null;
        };
        Insert: {
          accepted_at?: string | null;
          consent_version: string;
          created_at?: string;
          declined_at?: string | null;
          id?: string;
          manual_booking_id: string;
          owner_id: string;
          phone_snapshot?: string | null;
          revoked_at?: string | null;
          status: string;
          token_hash?: string | null;
        };
        Update: {
          accepted_at?: string | null;
          consent_version?: string;
          created_at?: string;
          declined_at?: string | null;
          id?: string;
          manual_booking_id?: string;
          owner_id?: string;
          phone_snapshot?: string | null;
          revoked_at?: string | null;
          status?: string;
          token_hash?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "manual_booking_sms_consents_manual_booking_id_fkey";
            columns: ["manual_booking_id"];
            isOneToOne: false;
            referencedRelation: "manual_bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "manual_booking_sms_consents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "manual_booking_sms_consents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "manual_booking_sms_consents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      manual_bookings: {
        Row: {
          amount: number | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          check_in: string;
          check_out: string;
          client_list: string | null;
          created_at: string | null;
          deposit_amount: number | null;
          deposit_paid_on: string | null;
          guest_name: string | null;
          guest_phone: string | null;
          guests_count: number | null;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          note: string | null;
          owner_id: string;
          property_id: string;
          renter_guest_id: string | null;
          source: string | null;
          status: string;
          status_before_cancel: string | null;
        };
        Insert: {
          amount?: number | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          check_in: string;
          check_out: string;
          client_list?: string | null;
          created_at?: string | null;
          deposit_amount?: number | null;
          deposit_paid_on?: string | null;
          guest_name?: string | null;
          guest_phone?: string | null;
          guests_count?: number | null;
          id?: string;
          marketing_consent?: boolean;
          marketing_consent_at?: string | null;
          note?: string | null;
          owner_id: string;
          property_id: string;
          renter_guest_id?: string | null;
          source?: string | null;
          status?: string;
          status_before_cancel?: string | null;
        };
        Update: {
          amount?: number | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          check_in?: string;
          check_out?: string;
          client_list?: string | null;
          created_at?: string | null;
          deposit_amount?: number | null;
          deposit_paid_on?: string | null;
          guest_name?: string | null;
          guest_phone?: string | null;
          guests_count?: number | null;
          id?: string;
          marketing_consent?: boolean;
          marketing_consent_at?: string | null;
          note?: string | null;
          owner_id?: string;
          property_id?: string;
          renter_guest_id?: string | null;
          source?: string | null;
          status?: string;
          status_before_cancel?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "manual_bookings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "manual_bookings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "manual_bookings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "manual_bookings_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "manual_bookings_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "manual_bookings_renter_guest_id_fkey";
            columns: ["renter_guest_id"];
            isOneToOne: false;
            referencedRelation: "renter_guests";
            referencedColumns: ["id"];
          },
        ];
      };
      media_upload_intents: {
        Row: {
          canonical_path: string | null;
          canonical_url: string | null;
          content_type: string;
          created_at: string;
          expected_bytes: number;
          expires_at: string;
          finalized_at: string | null;
          id: string;
          listing_id: string;
          listing_type: string;
          owner_id: string;
          quarantine_path: string;
          scanner_verdict: Json | null;
          status: string;
        };
        Insert: {
          canonical_path?: string | null;
          canonical_url?: string | null;
          content_type: string;
          created_at?: string;
          expected_bytes: number;
          expires_at: string;
          finalized_at?: string | null;
          id?: string;
          listing_id: string;
          listing_type: string;
          owner_id: string;
          quarantine_path: string;
          scanner_verdict?: Json | null;
          status?: string;
        };
        Update: {
          canonical_path?: string | null;
          canonical_url?: string | null;
          content_type?: string;
          created_at?: string;
          expected_bytes?: number;
          expires_at?: string;
          finalized_at?: string | null;
          id?: string;
          listing_id?: string;
          listing_type?: string;
          owner_id?: string;
          quarantine_path?: string;
          scanner_verdict?: Json | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "media_upload_intents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "media_upload_intents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_upload_intents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          action_url: string | null;
          broadcast_id: string | null;
          created_at: string | null;
          dashboard_scope: string | null;
          id: string;
          is_read: boolean | null;
          message: string | null;
          severity: string;
          title: string;
          type: string;
          user_id: string;
        };
        Insert: {
          action_url?: string | null;
          broadcast_id?: string | null;
          created_at?: string | null;
          dashboard_scope?: string | null;
          id?: string;
          is_read?: boolean | null;
          message?: string | null;
          severity?: string;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          action_url?: string | null;
          broadcast_id?: string | null;
          created_at?: string | null;
          dashboard_scope?: string | null;
          id?: string;
          is_read?: boolean | null;
          message?: string | null;
          severity?: string;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "broadcasts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_admin_notes: {
        Row: {
          notes: string | null;
          organization_id: string;
          updated_at: string;
        };
        Insert: {
          notes?: string | null;
          organization_id: string;
          updated_at?: string;
        };
        Update: {
          notes?: string | null;
          organization_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_admin_notes_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: true;
            referencedRelation: "admin_company_plans_v";
            referencedColumns: ["organization_id"];
          },
          {
            foreignKeyName: "organization_admin_notes_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: true;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_admin_notes_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: true;
            referencedRelation: "public_organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_members: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          id: string;
          organization_id: string;
          role: string;
          status: string;
          user_id: string;
        };
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          id?: string;
          organization_id: string;
          role?: string;
          status?: string;
          user_id: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          id?: string;
          organization_id?: string;
          role?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "organization_members_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "admin_company_plans_v";
            referencedColumns: ["organization_id"];
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "public_organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "organization_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_subscriptions: {
        Row: {
          amount_gel: number;
          created_at: string;
          expires_at: string;
          id: string;
          listing_limit: number | null;
          organization_id: string;
          starts_at: string;
          status: string;
          tier: string;
        };
        Insert: {
          amount_gel: number;
          created_at?: string;
          expires_at: string;
          id?: string;
          listing_limit?: number | null;
          organization_id: string;
          starts_at?: string;
          status?: string;
          tier: string;
        };
        Update: {
          amount_gel?: number;
          created_at?: string;
          expires_at?: string;
          id?: string;
          listing_limit?: number | null;
          organization_id?: string;
          starts_at?: string;
          status?: string;
          tier?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_subscriptions_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "admin_company_plans_v";
            referencedColumns: ["organization_id"];
          },
          {
            foreignKeyName: "organization_subscriptions_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_subscriptions_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "public_organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          address: string | null;
          brand_name: string;
          city: string | null;
          company_type: string;
          cover_url: string | null;
          created_at: string;
          id: string;
          identification_code: string;
          legal_name: string;
          location_lat: number | null;
          location_lng: number | null;
          logo_url: string | null;
          org_type: string;
          owner_id: string;
          phone: string | null;
          status: string;
          updated_at: string;
          verified_at: string | null;
          website: string | null;
        };
        Insert: {
          address?: string | null;
          brand_name: string;
          city?: string | null;
          company_type: string;
          cover_url?: string | null;
          created_at?: string;
          id?: string;
          identification_code: string;
          legal_name: string;
          location_lat?: number | null;
          location_lng?: number | null;
          logo_url?: string | null;
          org_type: string;
          owner_id: string;
          phone?: string | null;
          status?: string;
          updated_at?: string;
          verified_at?: string | null;
          website?: string | null;
        };
        Update: {
          address?: string | null;
          brand_name?: string;
          city?: string | null;
          company_type?: string;
          cover_url?: string | null;
          created_at?: string;
          id?: string;
          identification_code?: string;
          legal_name?: string;
          location_lat?: number | null;
          location_lng?: number | null;
          logo_url?: string | null;
          org_type?: string;
          owner_id?: string;
          phone?: string | null;
          status?: string;
          updated_at?: string;
          verified_at?: string | null;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "organizations_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organizations_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ownership_verification_documents: {
        Row: {
          byte_size: number;
          content_type: string;
          created_at: string;
          discarded_at: string | null;
          id: string;
          kind: string;
          owner_id: string | null;
          purge_claimed_at: string | null;
          purged_at: string | null;
          storage_path: string;
          upload_failed_at: string | null;
        };
        Insert: {
          byte_size: number;
          content_type: string;
          created_at?: string;
          discarded_at?: string | null;
          id?: string;
          kind: string;
          owner_id?: string | null;
          purge_claimed_at?: string | null;
          purged_at?: string | null;
          storage_path: string;
          upload_failed_at?: string | null;
        };
        Update: {
          byte_size?: number;
          content_type?: string;
          created_at?: string;
          discarded_at?: string | null;
          id?: string;
          kind?: string;
          owner_id?: string | null;
          purge_claimed_at?: string | null;
          purged_at?: string | null;
          storage_path?: string;
          upload_failed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ownership_verification_documents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "ownership_verification_documents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verification_documents_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ownership_verifications: {
        Row: {
          created_at: string;
          decision_note: string | null;
          id: string;
          identity_document_id: string;
          owner_id: string;
          property_id: string | null;
          registry_extract_document_id: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          service_id: string | null;
          status: string;
          submission_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          decision_note?: string | null;
          id?: string;
          identity_document_id: string;
          owner_id: string;
          property_id?: string | null;
          registry_extract_document_id: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          service_id?: string | null;
          status?: string;
          submission_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          decision_note?: string | null;
          id?: string;
          identity_document_id?: string;
          owner_id?: string;
          property_id?: string | null;
          registry_extract_document_id?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          service_id?: string | null;
          status?: string;
          submission_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ownership_verifications_identity_document_id_fkey";
            columns: ["identity_document_id"];
            isOneToOne: false;
            referencedRelation: "ownership_verification_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "ownership_verifications_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_registry_extract_document_id_fkey";
            columns: ["registry_extract_document_id"];
            isOneToOne: false;
            referencedRelation: "ownership_verification_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "ownership_verifications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ownership_verifications_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      page_views: {
        Row: {
          city: string | null;
          country: string | null;
          created_at: string;
          device: string | null;
          engaged_ms: number;
          id: string;
          last_seen_at: string | null;
          page_type: string | null;
          path: string | null;
          referrer_host: string | null;
          session_id: string | null;
          source: string | null;
          user_id: string | null;
          utm_campaign: string | null;
          utm_medium: string | null;
          utm_source: string | null;
          visitor_id: string;
        };
        Insert: {
          city?: string | null;
          country?: string | null;
          created_at?: string;
          device?: string | null;
          engaged_ms?: number;
          id?: string;
          last_seen_at?: string | null;
          page_type?: string | null;
          path?: string | null;
          referrer_host?: string | null;
          session_id?: string | null;
          source?: string | null;
          user_id?: string | null;
          utm_campaign?: string | null;
          utm_medium?: string | null;
          utm_source?: string | null;
          visitor_id: string;
        };
        Update: {
          city?: string | null;
          country?: string | null;
          created_at?: string;
          device?: string | null;
          engaged_ms?: number;
          id?: string;
          last_seen_at?: string | null;
          page_type?: string | null;
          path?: string | null;
          referrer_host?: string | null;
          session_id?: string | null;
          source?: string | null;
          user_id?: string | null;
          utm_campaign?: string | null;
          utm_medium?: string | null;
          utm_source?: string | null;
          visitor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "page_views_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "page_views_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "page_views_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_refunds: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          last_error: string | null;
          payment_id: string;
          provider_status: string | null;
          reason: string | null;
          requested_by: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          payment_id: string;
          provider_status?: string | null;
          reason?: string | null;
          requested_by?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          payment_id?: string;
          provider_status?: string | null;
          reason?: string | null;
          requested_by?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payment_refunds_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_refunds_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "payment_refunds_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_refunds_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_refunds_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "payment_refunds_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_refunds_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_refunds_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "payment_refunds_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_refunds_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          card_brand: string | null;
          card_last4: string | null;
          checkout_url: string | null;
          completed_at: string | null;
          created_at: string;
          credited_at: string | null;
          currency: string;
          id: string;
          last_checked_at: string | null;
          last_error: string | null;
          metadata: Json | null;
          provider: string;
          provider_status: string | null;
          provider_transaction_id: string | null;
          purpose: string;
          reference_id: string | null;
          refunded_amount: number;
          resume: Json | null;
          resume_claimed_at: string | null;
          return_path: string | null;
          review_flag: string | null;
          status: string;
          user_id: string | null;
        };
        Insert: {
          amount: number;
          card_brand?: string | null;
          card_last4?: string | null;
          checkout_url?: string | null;
          completed_at?: string | null;
          created_at?: string;
          credited_at?: string | null;
          currency?: string;
          id?: string;
          last_checked_at?: string | null;
          last_error?: string | null;
          metadata?: Json | null;
          provider?: string;
          provider_status?: string | null;
          provider_transaction_id?: string | null;
          purpose?: string;
          reference_id?: string | null;
          refunded_amount?: number;
          resume?: Json | null;
          resume_claimed_at?: string | null;
          return_path?: string | null;
          review_flag?: string | null;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          amount?: number;
          card_brand?: string | null;
          card_last4?: string | null;
          checkout_url?: string | null;
          completed_at?: string | null;
          created_at?: string;
          credited_at?: string | null;
          currency?: string;
          id?: string;
          last_checked_at?: string | null;
          last_error?: string | null;
          metadata?: Json | null;
          provider?: string;
          provider_status?: string | null;
          provider_transaction_id?: string | null;
          purpose?: string;
          reference_id?: string | null;
          refunded_amount?: number;
          resume?: Json | null;
          resume_claimed_at?: string | null;
          return_path?: string | null;
          review_flag?: string | null;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "payments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      price_overrides: {
        Row: {
          created_at: string;
          date: string;
          id: string;
          price: number;
          property_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          date: string;
          id?: string;
          price: number;
          property_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          date?: string;
          id?: string;
          price?: number;
          property_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "price_overrides_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "price_overrides_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      pricing_packages: {
        Row: {
          amount_gel: number;
          category: string;
          code: string;
          description: string | null;
          id: string;
          is_enabled: boolean;
          label: string | null;
          meta: Json;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          amount_gel: number;
          category: string;
          code: string;
          description?: string | null;
          id?: string;
          is_enabled?: boolean;
          label?: string | null;
          meta?: Json;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          amount_gel?: number;
          category?: string;
          code?: string;
          description?: string | null;
          id?: string;
          is_enabled?: boolean;
          label?: string | null;
          meta?: Json;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      profile_admin_notes: {
        Row: {
          notes: string | null;
          profile_id: string;
          updated_at: string;
        };
        Insert: {
          notes?: string | null;
          profile_id: string;
          updated_at?: string;
        };
        Update: {
          notes?: string | null;
          profile_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_admin_notes_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "profile_admin_notes_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_admin_notes_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          created_at: string | null;
          display_name: string;
          id: string;
          is_verified: boolean | null;
          marketing_email_consent: boolean | null;
          marketing_opt_out: boolean;
          marketing_sms_consent: boolean | null;
          marketing_whatsapp_consent: boolean | null;
          notification_prefs: Json | null;
          personal_id: string | null;
          phone: string | null;
          privacy_accepted_at: string | null;
          privacy_version: string | null;
          profile_type: string | null;
          push_consent: boolean | null;
          rating: number | null;
          response_time_minutes: number | null;
          role: Database["public"]["Enums"]["user_role"];
          terms_accepted_at: string | null;
          terms_version: string | null;
          updated_at: string | null;
          verified_at: string | null;
          whatsapp_enabled: boolean | null;
        };
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string | null;
          display_name: string;
          id: string;
          is_verified?: boolean | null;
          marketing_email_consent?: boolean | null;
          marketing_opt_out?: boolean;
          marketing_sms_consent?: boolean | null;
          marketing_whatsapp_consent?: boolean | null;
          notification_prefs?: Json | null;
          personal_id?: string | null;
          phone?: string | null;
          privacy_accepted_at?: string | null;
          privacy_version?: string | null;
          profile_type?: string | null;
          push_consent?: boolean | null;
          rating?: number | null;
          response_time_minutes?: number | null;
          role?: Database["public"]["Enums"]["user_role"];
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          updated_at?: string | null;
          verified_at?: string | null;
          whatsapp_enabled?: boolean | null;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string | null;
          display_name?: string;
          id?: string;
          is_verified?: boolean | null;
          marketing_email_consent?: boolean | null;
          marketing_opt_out?: boolean;
          marketing_sms_consent?: boolean | null;
          marketing_whatsapp_consent?: boolean | null;
          notification_prefs?: Json | null;
          personal_id?: string | null;
          phone?: string | null;
          privacy_accepted_at?: string | null;
          privacy_version?: string | null;
          profile_type?: string | null;
          push_consent?: boolean | null;
          rating?: number | null;
          response_time_minutes?: number | null;
          role?: Database["public"]["Enums"]["user_role"];
          terms_accepted_at?: string | null;
          terms_version?: string | null;
          updated_at?: string | null;
          verified_at?: string | null;
          whatsapp_enabled?: boolean | null;
        };
        Relationships: [];
      };
      project_updates: {
        Row: {
          created_at: string;
          id: string;
          note: string | null;
          owner_id: string;
          photos: string[];
          property_id: string;
          status: string | null;
          update_date: string;
          video_url: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          note?: string | null;
          owner_id: string;
          photos?: string[];
          property_id: string;
          status?: string | null;
          update_date?: string;
          video_url?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          note?: string | null;
          owner_id?: string;
          photos?: string[];
          property_id?: string;
          status?: string | null;
          update_date?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "project_updates_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "project_updates_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_updates_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_updates_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_updates_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      promocodes: {
        Row: {
          code: string;
          created_at: string;
          created_by: string | null;
          discount_type: string;
          discount_value: number;
          expires_at: string | null;
          id: string;
          is_active: boolean;
          max_uses: number | null;
          uses_count: number;
        };
        Insert: {
          code: string;
          created_at?: string;
          created_by?: string | null;
          discount_type: string;
          discount_value: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_uses?: number | null;
          uses_count?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          created_by?: string | null;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_uses?: number | null;
          uses_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "promocodes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "promocodes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "promocodes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      properties: {
        Row: {
          admin_notes: string | null;
          amenities: Json | null;
          area_sqm: number | null;
          bathrooms: number | null;
          cadastral_code: string | null;
          cadastral_code_public: boolean;
          capacity: number | null;
          check_in_time: string;
          cleaning_fee: number | null;
          completion_year: number | null;
          construction_image_url: string | null;
          construction_progress_percent: number | null;
          construction_stages: string[];
          construction_status: string | null;
          created_at: string | null;
          currency: string | null;
          description: string | null;
          developer: string | null;
          discount_expires_at: string | null;
          discount_percent: number | null;
          distance_to_slope_m: number | null;
          hotel_rooms: Json;
          hotel_stars: number | null;
          house_rules: Json | null;
          id: string;
          is_b2b_partner: boolean | null;
          is_for_sale: boolean | null;
          is_super_vip: boolean | null;
          is_vip: boolean | null;
          listing_number: number;
          location: string;
          location_lat: number | null;
          location_lng: number | null;
          min_booking_days: number | null;
          numeric_rating: number | null;
          organization_id: string | null;
          owner_id: string;
          phone: string | null;
          photos: string[] | null;
          price_per_night: number | null;
          progress_note: string | null;
          progress_note_updated_at: string | null;
          registration_readiness: string | null;
          renovation_status: string | null;
          roi_percent: number | null;
          roi_percent_max: number | null;
          room_type: string | null;
          rooms: number | null;
          sale_price: number | null;
          sale_price_currency: string;
          sale_price_gel: number | null;
          status: Database["public"]["Enums"]["listing_status"] | null;
          title: string;
          type: Database["public"]["Enums"]["property_type"];
          units_reserved: number;
          units_sold: number;
          units_total: number | null;
          updated_at: string | null;
          views_count: number | null;
          vip_expires_at: string | null;
          vip_expiry_notified_at: string | null;
          whatsapp: string | null;
        };
        Insert: {
          admin_notes?: string | null;
          amenities?: Json | null;
          area_sqm?: number | null;
          bathrooms?: number | null;
          cadastral_code?: string | null;
          cadastral_code_public?: boolean;
          capacity?: number | null;
          check_in_time?: string;
          cleaning_fee?: number | null;
          completion_year?: number | null;
          construction_image_url?: string | null;
          construction_progress_percent?: number | null;
          construction_stages?: string[];
          construction_status?: string | null;
          created_at?: string | null;
          currency?: string | null;
          description?: string | null;
          developer?: string | null;
          discount_expires_at?: string | null;
          discount_percent?: number | null;
          distance_to_slope_m?: number | null;
          hotel_rooms?: Json;
          hotel_stars?: number | null;
          house_rules?: Json | null;
          id?: string;
          is_b2b_partner?: boolean | null;
          is_for_sale?: boolean | null;
          is_super_vip?: boolean | null;
          is_vip?: boolean | null;
          listing_number?: number;
          location: string;
          location_lat?: number | null;
          location_lng?: number | null;
          min_booking_days?: number | null;
          numeric_rating?: number | null;
          organization_id?: string | null;
          owner_id: string;
          phone?: string | null;
          photos?: string[] | null;
          price_per_night?: number | null;
          progress_note?: string | null;
          progress_note_updated_at?: string | null;
          registration_readiness?: string | null;
          renovation_status?: string | null;
          roi_percent?: number | null;
          roi_percent_max?: number | null;
          room_type?: string | null;
          rooms?: number | null;
          sale_price?: number | null;
          sale_price_currency?: string;
          sale_price_gel?: number | null;
          status?: Database["public"]["Enums"]["listing_status"] | null;
          title: string;
          type: Database["public"]["Enums"]["property_type"];
          units_reserved?: number;
          units_sold?: number;
          units_total?: number | null;
          updated_at?: string | null;
          views_count?: number | null;
          vip_expires_at?: string | null;
          vip_expiry_notified_at?: string | null;
          whatsapp?: string | null;
        };
        Update: {
          admin_notes?: string | null;
          amenities?: Json | null;
          area_sqm?: number | null;
          bathrooms?: number | null;
          cadastral_code?: string | null;
          cadastral_code_public?: boolean;
          capacity?: number | null;
          check_in_time?: string;
          cleaning_fee?: number | null;
          completion_year?: number | null;
          construction_image_url?: string | null;
          construction_progress_percent?: number | null;
          construction_stages?: string[];
          construction_status?: string | null;
          created_at?: string | null;
          currency?: string | null;
          description?: string | null;
          developer?: string | null;
          discount_expires_at?: string | null;
          discount_percent?: number | null;
          distance_to_slope_m?: number | null;
          hotel_rooms?: Json;
          hotel_stars?: number | null;
          house_rules?: Json | null;
          id?: string;
          is_b2b_partner?: boolean | null;
          is_for_sale?: boolean | null;
          is_super_vip?: boolean | null;
          is_vip?: boolean | null;
          listing_number?: number;
          location?: string;
          location_lat?: number | null;
          location_lng?: number | null;
          min_booking_days?: number | null;
          numeric_rating?: number | null;
          organization_id?: string | null;
          owner_id?: string;
          phone?: string | null;
          photos?: string[] | null;
          price_per_night?: number | null;
          progress_note?: string | null;
          progress_note_updated_at?: string | null;
          registration_readiness?: string | null;
          renovation_status?: string | null;
          roi_percent?: number | null;
          roi_percent_max?: number | null;
          room_type?: string | null;
          rooms?: number | null;
          sale_price?: number | null;
          sale_price_currency?: string;
          sale_price_gel?: number | null;
          status?: Database["public"]["Enums"]["listing_status"] | null;
          title?: string;
          type?: Database["public"]["Enums"]["property_type"];
          units_reserved?: number;
          units_sold?: number;
          units_total?: number | null;
          updated_at?: string | null;
          views_count?: number | null;
          vip_expires_at?: string | null;
          vip_expiry_notified_at?: string | null;
          whatsapp?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "properties_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "admin_company_plans_v";
            referencedColumns: ["organization_id"];
          },
          {
            foreignKeyName: "properties_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "properties_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "public_organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "properties_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "properties_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "properties_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      property_admin_notes: {
        Row: {
          notes: string | null;
          property_id: string;
          updated_at: string;
        };
        Insert: {
          notes?: string | null;
          property_id: string;
          updated_at?: string;
        };
        Update: {
          notes?: string | null;
          property_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "property_admin_notes_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: true;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "property_admin_notes_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: true;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      rate_limit_counters: {
        Row: {
          count: number;
          key: string;
          reset_at: string;
        };
        Insert: {
          count?: number;
          key: string;
          reset_at: string;
        };
        Update: {
          count?: number;
          key?: string;
          reset_at?: string;
        };
        Relationships: [];
      };
      recently_viewed_listings: {
        Row: {
          id: string;
          property_id: string | null;
          service_id: string | null;
          user_id: string;
          viewed_at: string;
        };
        Insert: {
          id?: string;
          property_id?: string | null;
          service_id?: string | null;
          user_id: string;
          viewed_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string | null;
          service_id?: string | null;
          user_id?: string;
          viewed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recently_viewed_listings_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recently_viewed_listings_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recently_viewed_listings_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recently_viewed_listings_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recently_viewed_listings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "recently_viewed_listings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recently_viewed_listings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      renter_cleaners: {
        Row: {
          available: boolean;
          created_at: string | null;
          description: string | null;
          experience_years: number | null;
          id: string;
          languages: string[] | null;
          location: string | null;
          name: string;
          owner_id: string;
          phone: string | null;
          price_general: number | null;
          price_standard: number | null;
          schedule: string | null;
          updated_at: string | null;
        };
        Insert: {
          available?: boolean;
          created_at?: string | null;
          description?: string | null;
          experience_years?: number | null;
          id?: string;
          languages?: string[] | null;
          location?: string | null;
          name: string;
          owner_id: string;
          phone?: string | null;
          price_general?: number | null;
          price_standard?: number | null;
          schedule?: string | null;
          updated_at?: string | null;
        };
        Update: {
          available?: boolean;
          created_at?: string | null;
          description?: string | null;
          experience_years?: number | null;
          id?: string;
          languages?: string[] | null;
          location?: string | null;
          name?: string;
          owner_id?: string;
          phone?: string | null;
          price_general?: number | null;
          price_standard?: number | null;
          schedule?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "renter_cleaners_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "renter_cleaners_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "renter_cleaners_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      renter_guests: {
        Row: {
          blacklisted: boolean;
          created_at: string | null;
          id: string;
          name: string;
          note: string | null;
          owner_id: string;
          phone: string | null;
          profile_id: string | null;
          updated_at: string | null;
          visit_dates: string | null;
        };
        Insert: {
          blacklisted?: boolean;
          created_at?: string | null;
          id?: string;
          name: string;
          note?: string | null;
          owner_id: string;
          phone?: string | null;
          profile_id?: string | null;
          updated_at?: string | null;
          visit_dates?: string | null;
        };
        Update: {
          blacklisted?: boolean;
          created_at?: string | null;
          id?: string;
          name?: string;
          note?: string | null;
          owner_id?: string;
          phone?: string | null;
          profile_id?: string | null;
          updated_at?: string | null;
          visit_dates?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "renter_guests_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "renter_guests_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "renter_guests_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "renter_guests_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "renter_guests_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "renter_guests_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      renter_saved_cleaners: {
        Row: {
          cleaner_id: string;
          created_at: string;
          owner_id: string;
        };
        Insert: {
          cleaner_id: string;
          created_at?: string;
          owner_id: string;
        };
        Update: {
          cleaner_id?: string;
          created_at?: string;
          owner_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "renter_saved_cleaners_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "renter_saved_cleaners_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "renter_saved_cleaners_cleaner_id_fkey";
            columns: ["cleaner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "renter_saved_cleaners_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "renter_saved_cleaners_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "renter_saved_cleaners_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          ai_analyzed_at: string | null;
          ai_risk_tags: Json;
          ai_sentiment: string | null;
          booking_id: string | null;
          comment: string | null;
          created_at: string | null;
          guest_id: string | null;
          guest_name_snapshot: string | null;
          id: string;
          manual_booking_id: string | null;
          moderated_at: string | null;
          moderated_by: string | null;
          moderation_notes: string | null;
          property_id: string;
          rating: number;
          status: string;
        };
        Insert: {
          ai_analyzed_at?: string | null;
          ai_risk_tags?: Json;
          ai_sentiment?: string | null;
          booking_id?: string | null;
          comment?: string | null;
          created_at?: string | null;
          guest_id?: string | null;
          guest_name_snapshot?: string | null;
          id?: string;
          manual_booking_id?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          moderation_notes?: string | null;
          property_id: string;
          rating: number;
          status?: string;
        };
        Update: {
          ai_analyzed_at?: string | null;
          ai_risk_tags?: Json;
          ai_sentiment?: string | null;
          booking_id?: string | null;
          comment?: string | null;
          created_at?: string | null;
          guest_id?: string | null;
          guest_name_snapshot?: string | null;
          id?: string;
          manual_booking_id?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          moderation_notes?: string | null;
          property_id?: string;
          rating?: number;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "reviews_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_manual_booking_id_fkey";
            columns: ["manual_booking_id"];
            isOneToOne: false;
            referencedRelation: "manual_bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_moderated_by_fkey";
            columns: ["moderated_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "reviews_moderated_by_fkey";
            columns: ["moderated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_moderated_by_fkey";
            columns: ["moderated_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      sale_price_alert_rules: {
        Row: {
          created_at: string;
          enabled: boolean;
          owner_id: string;
          property_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          enabled?: boolean;
          owner_id: string;
          property_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          enabled?: boolean;
          owner_id?: string;
          property_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sale_price_alert_rules_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sale_price_alert_rules_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_alert_rules_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_alert_rules_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: true;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_alert_rules_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: true;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      sale_price_alert_subscriptions: {
        Row: {
          active: boolean;
          consent_version: string;
          property_id: string;
          subscribed_at: string;
          subscriber_id: string;
          unsubscribed_at: string | null;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          consent_version?: string;
          property_id: string;
          subscribed_at?: string;
          subscriber_id: string;
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          consent_version?: string;
          property_id?: string;
          subscribed_at?: string;
          subscriber_id?: string;
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sale_price_alert_subscriptions_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_alert_subscriptions_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_alert_subscriptions_subscriber_id_fkey";
            columns: ["subscriber_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sale_price_alert_subscriptions_subscriber_id_fkey";
            columns: ["subscriber_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_alert_subscriptions_subscriber_id_fkey";
            columns: ["subscriber_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sale_price_drop_events: {
        Row: {
          baseline_price: number;
          created_at: string;
          currency: string | null;
          id: string;
          last_decrease_at: string;
          latest_price: number;
          lowest_price: number;
          materialized_at: string | null;
          outcome_reason: string | null;
          payer_id: string;
          property_id: string;
          property_title: string;
          send_after: string;
          status: string;
          updated_at: string;
          window_started_at: string;
        };
        Insert: {
          baseline_price: number;
          created_at?: string;
          currency?: string | null;
          id?: string;
          last_decrease_at?: string;
          latest_price: number;
          lowest_price: number;
          materialized_at?: string | null;
          outcome_reason?: string | null;
          payer_id: string;
          property_id: string;
          property_title: string;
          send_after: string;
          status?: string;
          updated_at?: string;
          window_started_at?: string;
        };
        Update: {
          baseline_price?: number;
          created_at?: string;
          currency?: string | null;
          id?: string;
          last_decrease_at?: string;
          latest_price?: number;
          lowest_price?: number;
          materialized_at?: string | null;
          outcome_reason?: string | null;
          payer_id?: string;
          property_id?: string;
          property_title?: string;
          send_after?: string;
          status?: string;
          updated_at?: string;
          window_started_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sale_price_drop_events_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sale_price_drop_events_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_drop_events_payer_id_fkey";
            columns: ["payer_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_drop_events_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_price_drop_events_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      service_admin_notes: {
        Row: {
          notes: string | null;
          service_id: string;
          updated_at: string;
        };
        Insert: {
          notes?: string | null;
          service_id: string;
          updated_at?: string;
        };
        Update: {
          notes?: string | null;
          service_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_admin_notes_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: true;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_admin_notes_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: true;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      service_menu_items: {
        Row: {
          created_at: string;
          currency: string;
          description: string | null;
          discount_expires_at: string | null;
          discount_percent: number;
          id: string;
          is_available: boolean;
          name: string;
          photo_url: string | null;
          price: number;
          service_id: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          currency?: string;
          description?: string | null;
          discount_expires_at?: string | null;
          discount_percent?: number;
          id?: string;
          is_available?: boolean;
          name: string;
          photo_url?: string | null;
          price: number;
          service_id: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          currency?: string;
          description?: string | null;
          discount_expires_at?: string | null;
          discount_percent?: number;
          id?: string;
          is_available?: boolean;
          name?: string;
          photo_url?: string | null;
          price?: number;
          service_id?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_menu_items_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_menu_items_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: {
          accommodation: string | null;
          activity_category: string | null;
          activity_type: string | null;
          admin_notes: string | null;
          age_min: string | null;
          avg_check: string | null;
          category: Database["public"]["Enums"]["service_category"];
          coords: Json | null;
          created_at: string | null;
          cuisine_type: string | null;
          currency: string | null;
          description: string | null;
          discount_expires_at: string | null;
          discount_percent: number | null;
          driver_name: string | null;
          duration: string | null;
          employment_schedule: string | null;
          employment_type: string | null;
          equipment: string[] | null;
          experience_required: string | null;
          features: string[] | null;
          good_for: string | null;
          has_delivery: boolean | null;
          has_kids_area: boolean;
          has_live_music: boolean;
          has_lounge: boolean;
          id: string;
          is_new: boolean;
          is_super_vip: boolean | null;
          is_vip: boolean | null;
          languages: string[] | null;
          listing_number: number;
          location: string | null;
          meals: string | null;
          menu: Json | null;
          menu_url: string | null;
          menu_views_count: number;
          operating_hours: string | null;
          owner_id: string;
          phone: string | null;
          photos: string[] | null;
          position: string | null;
          price: number | null;
          price_unit: string | null;
          provider_name: string | null;
          rating: number | null;
          requirements: string | null;
          restaurant_type: string | null;
          reviews_count: number | null;
          route: string | null;
          route_pricing: Json | null;
          routes: string[] | null;
          safety_notes: string | null;
          salary_daily: number | null;
          salary_max: number | null;
          salary_min: number | null;
          salary_range: string | null;
          salary_type: string | null;
          schedule: string | null;
          service_field: string | null;
          status: Database["public"]["Enums"]["listing_status"] | null;
          title: string;
          transport_type: string | null;
          updated_at: string | null;
          vehicle_capacity: number | null;
          vehicle_color: string | null;
          vehicle_make: string | null;
          views_count: number | null;
          vip_expires_at: string | null;
          vip_expiry_notified_at: string | null;
          whatsapp: string | null;
          work_schedule: string | null;
        };
        Insert: {
          accommodation?: string | null;
          activity_category?: string | null;
          activity_type?: string | null;
          admin_notes?: string | null;
          age_min?: string | null;
          avg_check?: string | null;
          category: Database["public"]["Enums"]["service_category"];
          coords?: Json | null;
          created_at?: string | null;
          cuisine_type?: string | null;
          currency?: string | null;
          description?: string | null;
          discount_expires_at?: string | null;
          discount_percent?: number | null;
          driver_name?: string | null;
          duration?: string | null;
          employment_schedule?: string | null;
          employment_type?: string | null;
          equipment?: string[] | null;
          experience_required?: string | null;
          features?: string[] | null;
          good_for?: string | null;
          has_delivery?: boolean | null;
          has_kids_area?: boolean;
          has_live_music?: boolean;
          has_lounge?: boolean;
          id?: string;
          is_new?: boolean;
          is_super_vip?: boolean | null;
          is_vip?: boolean | null;
          languages?: string[] | null;
          listing_number?: number;
          location?: string | null;
          meals?: string | null;
          menu?: Json | null;
          menu_url?: string | null;
          menu_views_count?: number;
          operating_hours?: string | null;
          owner_id: string;
          phone?: string | null;
          photos?: string[] | null;
          position?: string | null;
          price?: number | null;
          price_unit?: string | null;
          provider_name?: string | null;
          rating?: number | null;
          requirements?: string | null;
          restaurant_type?: string | null;
          reviews_count?: number | null;
          route?: string | null;
          route_pricing?: Json | null;
          routes?: string[] | null;
          safety_notes?: string | null;
          salary_daily?: number | null;
          salary_max?: number | null;
          salary_min?: number | null;
          salary_range?: string | null;
          salary_type?: string | null;
          schedule?: string | null;
          service_field?: string | null;
          status?: Database["public"]["Enums"]["listing_status"] | null;
          title: string;
          transport_type?: string | null;
          updated_at?: string | null;
          vehicle_capacity?: number | null;
          vehicle_color?: string | null;
          vehicle_make?: string | null;
          views_count?: number | null;
          vip_expires_at?: string | null;
          vip_expiry_notified_at?: string | null;
          whatsapp?: string | null;
          work_schedule?: string | null;
        };
        Update: {
          accommodation?: string | null;
          activity_category?: string | null;
          activity_type?: string | null;
          admin_notes?: string | null;
          age_min?: string | null;
          avg_check?: string | null;
          category?: Database["public"]["Enums"]["service_category"];
          coords?: Json | null;
          created_at?: string | null;
          cuisine_type?: string | null;
          currency?: string | null;
          description?: string | null;
          discount_expires_at?: string | null;
          discount_percent?: number | null;
          driver_name?: string | null;
          duration?: string | null;
          employment_schedule?: string | null;
          employment_type?: string | null;
          equipment?: string[] | null;
          experience_required?: string | null;
          features?: string[] | null;
          good_for?: string | null;
          has_delivery?: boolean | null;
          has_kids_area?: boolean;
          has_live_music?: boolean;
          has_lounge?: boolean;
          id?: string;
          is_new?: boolean;
          is_super_vip?: boolean | null;
          is_vip?: boolean | null;
          languages?: string[] | null;
          listing_number?: number;
          location?: string | null;
          meals?: string | null;
          menu?: Json | null;
          menu_url?: string | null;
          menu_views_count?: number;
          operating_hours?: string | null;
          owner_id?: string;
          phone?: string | null;
          photos?: string[] | null;
          position?: string | null;
          price?: number | null;
          price_unit?: string | null;
          provider_name?: string | null;
          rating?: number | null;
          requirements?: string | null;
          restaurant_type?: string | null;
          reviews_count?: number | null;
          route?: string | null;
          route_pricing?: Json | null;
          routes?: string[] | null;
          safety_notes?: string | null;
          salary_daily?: number | null;
          salary_max?: number | null;
          salary_min?: number | null;
          salary_range?: string | null;
          salary_type?: string | null;
          schedule?: string | null;
          service_field?: string | null;
          status?: Database["public"]["Enums"]["listing_status"] | null;
          title?: string;
          transport_type?: string | null;
          updated_at?: string | null;
          vehicle_capacity?: number | null;
          vehicle_color?: string | null;
          vehicle_make?: string | null;
          views_count?: number | null;
          vip_expires_at?: string | null;
          vip_expiry_notified_at?: string | null;
          whatsapp?: string | null;
          work_schedule?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "services_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "services_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "services_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      signup_links: {
        Row: {
          code: string;
          created_at: string;
          created_by: string | null;
          destination: string;
          id: string;
          is_active: boolean;
          label: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          created_by?: string | null;
          destination: string;
          id?: string;
          is_active?: boolean;
          label: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          created_by?: string | null;
          destination?: string;
          id?: string;
          is_active?: boolean;
          label?: string;
        };
        Relationships: [
          {
            foreignKeyName: "signup_links_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "signup_links_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "signup_links_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: {
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: Json;
        };
        Insert: {
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json;
        };
        Update: {
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "site_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "site_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "site_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      smart_match_offers: {
        Row: {
          created_at: string;
          guest_seen: boolean;
          id: string;
          offered_price: number;
          property_id: string;
          renter_id: string;
          request_id: string;
          status: string;
        };
        Insert: {
          created_at?: string;
          guest_seen?: boolean;
          id?: string;
          offered_price: number;
          property_id: string;
          renter_id: string;
          request_id: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          guest_seen?: boolean;
          id?: string;
          offered_price?: number;
          property_id?: string;
          renter_id?: string;
          request_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "smart_match_offers_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "smart_match_offers_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "smart_match_offers_renter_id_fkey";
            columns: ["renter_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "smart_match_offers_renter_id_fkey";
            columns: ["renter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "smart_match_offers_renter_id_fkey";
            columns: ["renter_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "smart_match_offers_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "smart_match_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      smart_match_requests: {
        Row: {
          budget_max: number | null;
          budget_min: number | null;
          check_in: string | null;
          check_out: string | null;
          created_at: string | null;
          guest_id: string;
          guests_count: number | null;
          id: string;
          matched_properties: string[] | null;
          preferences: Json | null;
          status: string | null;
          zone: string | null;
        };
        Insert: {
          budget_max?: number | null;
          budget_min?: number | null;
          check_in?: string | null;
          check_out?: string | null;
          created_at?: string | null;
          guest_id: string;
          guests_count?: number | null;
          id?: string;
          matched_properties?: string[] | null;
          preferences?: Json | null;
          status?: string | null;
          zone?: string | null;
        };
        Update: {
          budget_max?: number | null;
          budget_min?: number | null;
          check_in?: string | null;
          check_out?: string | null;
          created_at?: string | null;
          guest_id?: string;
          guests_count?: number | null;
          id?: string;
          matched_properties?: string[] | null;
          preferences?: Json | null;
          status?: string | null;
          zone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "smart_match_requests_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "smart_match_requests_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "smart_match_requests_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_automation_rules: {
        Row: {
          check_in_reminder_enabled: boolean;
          check_in_reminder_hours_before: number;
          created_at: string;
          review_request_enabled: boolean;
          review_request_hours_after: number;
          updated_at: string;
          user_id: string;
          win_back_days_after: number;
          win_back_discount_period: string | null;
          win_back_discount_value: string | null;
          win_back_enabled: boolean;
        };
        Insert: {
          check_in_reminder_enabled?: boolean;
          check_in_reminder_hours_before?: number;
          created_at?: string;
          review_request_enabled?: boolean;
          review_request_hours_after?: number;
          updated_at?: string;
          user_id: string;
          win_back_days_after?: number;
          win_back_discount_period?: string | null;
          win_back_discount_value?: string | null;
          win_back_enabled?: boolean;
        };
        Update: {
          check_in_reminder_enabled?: boolean;
          check_in_reminder_hours_before?: number;
          created_at?: string;
          review_request_enabled?: boolean;
          review_request_hours_after?: number;
          updated_at?: string;
          user_id?: string;
          win_back_days_after?: number;
          win_back_discount_period?: string | null;
          win_back_discount_value?: string | null;
          win_back_enabled?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "sms_automation_rules_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_automation_rules_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_automation_rules_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_broadcasts: {
        Row: {
          admin_notes: string | null;
          audience: Database["public"]["Enums"]["sms_broadcast_audience"];
          audience_snapshot: Json;
          created_at: string;
          id: string;
          message: string;
          recipient_count: number;
          reviewed_at: string | null;
          reviewed_by: string | null;
          sender_id: string;
          status: Database["public"]["Enums"]["sms_broadcast_status"];
        };
        Insert: {
          admin_notes?: string | null;
          audience: Database["public"]["Enums"]["sms_broadcast_audience"];
          audience_snapshot?: Json;
          created_at?: string;
          id?: string;
          message: string;
          recipient_count?: number;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          sender_id: string;
          status?: Database["public"]["Enums"]["sms_broadcast_status"];
        };
        Update: {
          admin_notes?: string | null;
          audience?: Database["public"]["Enums"]["sms_broadcast_audience"];
          audience_snapshot?: Json;
          created_at?: string;
          id?: string;
          message?: string;
          recipient_count?: number;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          sender_id?: string;
          status?: Database["public"]["Enums"]["sms_broadcast_status"];
        };
        Relationships: [
          {
            foreignKeyName: "sms_broadcasts_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_broadcasts_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_broadcasts_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_broadcasts_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_broadcasts_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_broadcasts_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_messages: {
        Row: {
          created_at: string | null;
          from_user_id: string;
          id: string;
          is_read: boolean | null;
          message: string;
          property_id: string | null;
          to_user_id: string;
        };
        Insert: {
          created_at?: string | null;
          from_user_id: string;
          id?: string;
          is_read?: boolean | null;
          message: string;
          property_id?: string | null;
          to_user_id: string;
        };
        Update: {
          created_at?: string | null;
          from_user_id?: string;
          id?: string;
          is_read?: boolean | null;
          message?: string;
          property_id?: string | null;
          to_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sms_messages_from_user_id_fkey";
            columns: ["from_user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_messages_from_user_id_fkey";
            columns: ["from_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_messages_from_user_id_fkey";
            columns: ["from_user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_messages_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_messages_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_messages_to_user_id_fkey";
            columns: ["to_user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_messages_to_user_id_fkey";
            columns: ["to_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_messages_to_user_id_fkey";
            columns: ["to_user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_optout_tokens: {
        Row: {
          consent_id: string;
          created_at: string;
          expires_at: string;
          manual_booking_id: string;
          owner_id: string;
          token_hash: string;
          used_at: string | null;
        };
        Insert: {
          consent_id: string;
          created_at?: string;
          expires_at?: string;
          manual_booking_id: string;
          owner_id: string;
          token_hash: string;
          used_at?: string | null;
        };
        Update: {
          consent_id?: string;
          created_at?: string;
          expires_at?: string;
          manual_booking_id?: string;
          owner_id?: string;
          token_hash?: string;
          used_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sms_optout_tokens_consent_id_fkey";
            columns: ["consent_id"];
            isOneToOne: false;
            referencedRelation: "manual_booking_sms_consents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_optout_tokens_manual_booking_id_fkey";
            columns: ["manual_booking_id"];
            isOneToOne: false;
            referencedRelation: "manual_bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_optout_tokens_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_optout_tokens_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_optout_tokens_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_outbound: {
        Row: {
          admin_notes: string | null;
          automation_kind: string | null;
          available_at: string;
          broadcast_id: string | null;
          charged_at: string | null;
          contact_event_id: string | null;
          created_at: string;
          delivered_at: string | null;
          dispatch_attempt_count: number;
          dispatch_claim_token: string | null;
          dispatch_claimed_at: string | null;
          expires_at: string | null;
          id: string;
          legacy_origin: boolean;
          message: string;
          price_drop_event_id: string | null;
          provider_checked_at: string | null;
          provider_message_id: string | null;
          provider_response: Json | null;
          recipient_id: string | null;
          recipient_phone: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          send_started_at: string | null;
          sender_id: string;
          sent_at: string | null;
          source_booking_id: string | null;
          source_cleaning_task_id: string | null;
          source_manual_booking_id: string | null;
          source_notification_id: string | null;
          status: Database["public"]["Enums"]["sms_outbound_status"];
          submitted_at: string | null;
        };
        Insert: {
          admin_notes?: string | null;
          automation_kind?: string | null;
          available_at?: string;
          broadcast_id?: string | null;
          charged_at?: string | null;
          contact_event_id?: string | null;
          created_at?: string;
          delivered_at?: string | null;
          dispatch_attempt_count?: number;
          dispatch_claim_token?: string | null;
          dispatch_claimed_at?: string | null;
          expires_at?: string | null;
          id?: string;
          legacy_origin?: boolean;
          message: string;
          price_drop_event_id?: string | null;
          provider_checked_at?: string | null;
          provider_message_id?: string | null;
          provider_response?: Json | null;
          recipient_id?: string | null;
          recipient_phone: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          send_started_at?: string | null;
          sender_id: string;
          sent_at?: string | null;
          source_booking_id?: string | null;
          source_cleaning_task_id?: string | null;
          source_manual_booking_id?: string | null;
          source_notification_id?: string | null;
          status?: Database["public"]["Enums"]["sms_outbound_status"];
          submitted_at?: string | null;
        };
        Update: {
          admin_notes?: string | null;
          automation_kind?: string | null;
          available_at?: string;
          broadcast_id?: string | null;
          charged_at?: string | null;
          contact_event_id?: string | null;
          created_at?: string;
          delivered_at?: string | null;
          dispatch_attempt_count?: number;
          dispatch_claim_token?: string | null;
          dispatch_claimed_at?: string | null;
          expires_at?: string | null;
          id?: string;
          legacy_origin?: boolean;
          message?: string;
          price_drop_event_id?: string | null;
          provider_checked_at?: string | null;
          provider_message_id?: string | null;
          provider_response?: Json | null;
          recipient_id?: string | null;
          recipient_phone?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          send_started_at?: string | null;
          sender_id?: string;
          sent_at?: string | null;
          source_booking_id?: string | null;
          source_cleaning_task_id?: string | null;
          source_manual_booking_id?: string | null;
          source_notification_id?: string | null;
          status?: Database["public"]["Enums"]["sms_outbound_status"];
          submitted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sms_outbound_broadcast_id_fkey";
            columns: ["broadcast_id"];
            isOneToOne: false;
            referencedRelation: "sms_broadcasts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_contact_event_id_fkey";
            columns: ["contact_event_id"];
            isOneToOne: false;
            referencedRelation: "contact_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_price_drop_event_id_fkey";
            columns: ["price_drop_event_id"];
            isOneToOne: false;
            referencedRelation: "sale_price_drop_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_outbound_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_outbound_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_outbound_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_source_booking_id_fkey";
            columns: ["source_booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_source_cleaning_task_id_fkey";
            columns: ["source_cleaning_task_id"];
            isOneToOne: false;
            referencedRelation: "cleaning_tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_source_manual_booking_id_fkey";
            columns: ["source_manual_booking_id"];
            isOneToOne: false;
            referencedRelation: "manual_bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_source_notification_id_fkey";
            columns: ["source_notification_id"];
            isOneToOne: false;
            referencedRelation: "notifications";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_outbound_events: {
        Row: {
          from_status: string | null;
          id: number;
          occurred_at: string;
          outbound_id: string;
          reason: string | null;
          report_status: number | null;
          source: string;
          to_status: string;
        };
        Insert: {
          from_status?: string | null;
          id?: never;
          occurred_at?: string;
          outbound_id: string;
          reason?: string | null;
          report_status?: number | null;
          source: string;
          to_status: string;
        };
        Update: {
          from_status?: string | null;
          id?: never;
          occurred_at?: string;
          outbound_id?: string;
          reason?: string | null;
          report_status?: number | null;
          source?: string;
          to_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sms_outbound_events_outbound_id_fkey";
            columns: ["outbound_id"];
            isOneToOne: false;
            referencedRelation: "sms_outbound";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_outbound_events_outbound_id_fkey";
            columns: ["outbound_id"];
            isOneToOne: false;
            referencedRelation: "sms_outbound_delivery_v";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_provider_purchases: {
        Row: {
          amount_gel: number;
          comment: string | null;
          created_at: string;
          created_by: string | null;
          expense_id: string;
          id: string;
          invoice_ref: string | null;
          purchase_no: number;
          purchased_on: string;
          unit_cost: number | null;
          units: number;
          void_expense_id: string | null;
          void_reason: string | null;
          voided_at: string | null;
          voided_by: string | null;
        };
        Insert: {
          amount_gel: number;
          comment?: string | null;
          created_at?: string;
          created_by?: string | null;
          expense_id: string;
          id?: string;
          invoice_ref?: string | null;
          purchase_no?: never;
          purchased_on: string;
          unit_cost?: number | null;
          units: number;
          void_expense_id?: string | null;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Update: {
          amount_gel?: number;
          comment?: string | null;
          created_at?: string;
          created_by?: string | null;
          expense_id?: string;
          id?: string;
          invoice_ref?: string | null;
          purchase_no?: never;
          purchased_on?: string;
          unit_cost?: number | null;
          units?: number;
          void_expense_id?: string | null;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sms_provider_purchases_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_provider_purchases_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_provider_purchases_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_provider_purchases_expense_id_fkey";
            columns: ["expense_id"];
            isOneToOne: true;
            referencedRelation: "finance_expenses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_provider_purchases_void_expense_id_fkey";
            columns: ["void_expense_id"];
            isOneToOne: false;
            referencedRelation: "finance_expenses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_provider_purchases_voided_by_fkey";
            columns: ["voided_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "sms_provider_purchases_voided_by_fkey";
            columns: ["voided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sms_provider_purchases_voided_by_fkey";
            columns: ["voided_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sms_usage_ledger: {
        Row: {
          category: string;
          created_at: string;
          credit_charged: boolean;
          id: string;
          kind: string;
          notification_type: string | null;
          provider_message_id: string | null;
          segments: number;
          sent_at: string;
          source: string;
          source_id: string;
          status: string;
          units: number;
          updated_at: string;
        };
        Insert: {
          category: string;
          created_at?: string;
          credit_charged?: boolean;
          id?: string;
          kind: string;
          notification_type?: string | null;
          provider_message_id?: string | null;
          segments: number;
          sent_at: string;
          source: string;
          source_id: string;
          status: string;
          units: number;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          credit_charged?: boolean;
          id?: string;
          kind?: string;
          notification_type?: string | null;
          provider_message_id?: string | null;
          segments?: number;
          sent_at?: string;
          source?: string;
          source_id?: string;
          status?: string;
          units?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      support_questions: {
        Row: {
          cabinet: string;
          created_at: string;
          guide: boolean;
          id: number;
          intent: string;
          locale: string;
          path: string;
          problems: number;
          question: string | null;
          rating: string | null;
          ref: string;
          repaired: boolean;
          signed_in: boolean;
          source: string;
          topic: string;
        };
        Insert: {
          cabinet: string;
          created_at?: string;
          guide?: boolean;
          id?: never;
          intent?: string;
          locale: string;
          path: string;
          problems?: number;
          question?: string | null;
          rating?: string | null;
          ref: string;
          repaired?: boolean;
          signed_in: boolean;
          source: string;
          topic: string;
        };
        Update: {
          cabinet?: string;
          created_at?: string;
          guide?: boolean;
          id?: never;
          intent?: string;
          locale?: string;
          path?: string;
          problems?: number;
          question?: string | null;
          rating?: string | null;
          ref?: string;
          repaired?: boolean;
          signed_in?: boolean;
          source?: string;
          topic?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          amount: number;
          created_at: string | null;
          description: string | null;
          id: string;
          reference_id: string | null;
          type: Database["public"]["Enums"]["transaction_type"];
          user_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string | null;
          description?: string | null;
          id?: string;
          reference_id?: string | null;
          type: Database["public"]["Enums"]["transaction_type"];
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string | null;
          description?: string | null;
          id?: string;
          reference_id?: string | null;
          type?: Database["public"]["Enums"]["transaction_type"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_consents: {
        Row: {
          created_at: string;
          granted: boolean;
          id: string;
          kind: string;
          source: string;
          user_id: string;
          version: string | null;
        };
        Insert: {
          created_at?: string;
          granted: boolean;
          id?: string;
          kind: string;
          source: string;
          user_id: string;
          version?: string | null;
        };
        Update: {
          created_at?: string;
          granted?: boolean;
          id?: string;
          kind?: string;
          source?: string;
          user_id?: string;
          version?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_consents_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "user_consents_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_consents_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_group_members: {
        Row: {
          created_at: string;
          group_id: string;
          id: string;
          role: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          group_id: string;
          id?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          group_id?: string;
          id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "user_groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "user_group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_groups: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          note: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          note?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          note?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_groups_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "user_groups_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_groups_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_subscriptions: {
        Row: {
          amount_paid: number | null;
          created_at: string;
          expires_at: string;
          fb_profile_url: string | null;
          id: string;
          package_id: string | null;
          payment_transaction_id: string | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          starts_at: string;
          status: string;
          user_id: string;
        };
        Insert: {
          amount_paid?: number | null;
          created_at?: string;
          expires_at: string;
          fb_profile_url?: string | null;
          id?: string;
          package_id?: string | null;
          payment_transaction_id?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          starts_at: string;
          status?: string;
          user_id: string;
        };
        Update: {
          amount_paid?: number | null;
          created_at?: string;
          expires_at?: string;
          fb_profile_url?: string | null;
          id?: string;
          package_id?: string | null;
          payment_transaction_id?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          starts_at?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "pricing_packages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_subscriptions_payment_transaction_id_fkey";
            columns: ["payment_transaction_id"];
            isOneToOne: false;
            referencedRelation: "admin_purchases_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_subscriptions_payment_transaction_id_fkey";
            columns: ["payment_transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_subscriptions_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "user_subscriptions_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_subscriptions_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "user_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      verifications: {
        Row: {
          admin_notes: string | null;
          created_at: string | null;
          documents: Json | null;
          id: string;
          property_id: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["verification_status"] | null;
          user_id: string;
        };
        Insert: {
          admin_notes?: string | null;
          created_at?: string | null;
          documents?: Json | null;
          id?: string;
          property_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["verification_status"] | null;
          user_id: string;
        };
        Update: {
          admin_notes?: string | null;
          created_at?: string | null;
          documents?: Json | null;
          id?: string;
          property_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["verification_status"] | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "verifications_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verifications_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verifications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "verifications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verifications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "verifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      zones: {
        Row: {
          created_at: string;
          description_ka: string;
          icon: string;
          id: string;
          is_active: boolean;
          lat: number;
          lng: number;
          name_ka: string;
          price_per_sqm_override: number | null;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description_ka?: string;
          icon?: string;
          id?: string;
          is_active?: boolean;
          lat: number;
          lng: number;
          name_ka: string;
          price_per_sqm_override?: number | null;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description_ka?: string;
          icon?: string;
          id?: string;
          is_active?: boolean;
          lat?: number;
          lng?: number;
          name_ka?: string;
          price_per_sqm_override?: number | null;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      admin_company_plans_v: {
        Row: {
          amount_gel: number | null;
          brand_name: string | null;
          created_at: string | null;
          expires_at: string | null;
          last_expires_at: string | null;
          last_tier: string | null;
          legal_name: string | null;
          listing_limit: number | null;
          org_status: string | null;
          organization_id: string | null;
          owner_id: string | null;
          owner_name: string | null;
          owner_phone: string | null;
          plan_id: string | null;
          starts_at: string | null;
          state: string | null;
          tier: string | null;
          used_listings: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "organizations_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organizations_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_listing_promotions_v: {
        Row: {
          category: string | null;
          cover_photo: string | null;
          created_at: string | null;
          discount_active: boolean | null;
          discount_applicable: boolean | null;
          discount_expires_at: string | null;
          discount_percent: number | null;
          discount_permanent: boolean | null;
          id: string | null;
          is_super_vip: boolean | null;
          is_vip: boolean | null;
          kind: string | null;
          owner_id: string | null;
          owner_name: string | null;
          owner_phone: string | null;
          status: string | null;
          subtype: string | null;
          title: string | null;
          vip_expires_at: string | null;
          vip_permanent: boolean | null;
          vip_tier: string | null;
        };
        Relationships: [];
      };
      admin_membership_overview_v: {
        Row: {
          active_rental_count: number | null;
          coverage_expires_at: string | null;
          coverage_id: string | null;
          coverage_starts_at: string | null;
          covered_now: boolean | null;
          current_expires_at: string | null;
          current_id: string | null;
          current_package_code: string | null;
          current_price_tier: string | null;
          current_season: string | null;
          current_starts_at: string | null;
          display_name: string | null;
          last_expired_at: string | null;
          latest_status: string | null;
          next_expires_at: string | null;
          next_id: string | null;
          next_package_code: string | null;
          next_price_tier: string | null;
          next_season: string | null;
          next_starts_at: string | null;
          pending_created_at: string | null;
          pending_id: string | null;
          pending_package_code: string | null;
          pending_season: string | null;
          phone: string | null;
          profile_created_at: string | null;
          rental_count: number | null;
          role: string | null;
          row_count: number | null;
          state: string | null;
          user_id: string | null;
        };
        Relationships: [];
      };
      admin_purchases_v: {
        Row: {
          amount: number | null;
          created_at: string | null;
          description: string | null;
          id: string | null;
          listing_id: string | null;
          listing_kind: string | null;
          listing_title: string | null;
          membership_status: string | null;
          organization_name: string | null;
          refunded: number | null;
          service: string | null;
          user_id: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      analytics_person_map_v: {
        Row: {
          user_id: string | null;
          visitor_id: string | null;
        };
        Relationships: [];
      };
      finance_invoices_v: {
        Row: {
          cancel_reason: string | null;
          cancelled_at: string | null;
          created_at: string | null;
          created_by: string | null;
          discount_amount: number | null;
          display_status: string | null;
          due_date: string | null;
          duplicated_from: string | null;
          has_share_link: boolean | null;
          id: string | null;
          invoice_number: string | null;
          is_overdue: boolean | null;
          issue_date: string | null;
          issued_at: string | null;
          issuer: Json | null;
          items: Json | null;
          last_sent_to: string | null;
          net_paid: number | null;
          notes: string | null;
          number_seq: number | null;
          number_year: number | null;
          paid_amount: number | null;
          payment_id: string | null;
          payment_method: string | null;
          recipient_address: string | null;
          recipient_email: string | null;
          recipient_name: string | null;
          recipient_phone: string | null;
          recipient_profile_id: string | null;
          recipient_tax_id: string | null;
          recipient_type: string | null;
          refunded_amount: number | null;
          related_reference: string | null;
          remaining: number | null;
          sent_at: string | null;
          sent_count: number | null;
          share_expires_at: string | null;
          status: string | null;
          subtotal: number | null;
          terms: string | null;
          total: number | null;
          updated_at: string | null;
          vat_amount: number | null;
          vat_rate: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "invoices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_duplicated_from_fkey";
            columns: ["duplicated_from"];
            isOneToOne: false;
            referencedRelation: "finance_invoices_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_duplicated_from_fkey";
            columns: ["duplicated_from"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: true;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_recipient_profile_id_fkey";
            columns: ["recipient_profile_id"];
            isOneToOne: false;
            referencedRelation: "admin_membership_overview_v";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "invoices_recipient_profile_id_fkey";
            columns: ["recipient_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_recipient_profile_id_fkey";
            columns: ["recipient_profile_id"];
            isOneToOne: false;
            referencedRelation: "public_listing_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      finance_ledger_v: {
        Row: {
          amount: number | null;
          flow: string | null;
          occurred_at: string | null;
          owner_amount: number | null;
          record_id: string | null;
          revenue_type: string | null;
          source: string | null;
        };
        Relationships: [];
      };
      finance_payments_v: {
        Row: {
          amount: number | null;
          created_at: string | null;
          entry_no: number | null;
          id: string | null;
          invoice_id: string | null;
          invoice_number: string | null;
          net_amount: number | null;
          note: string | null;
          object_title: string | null;
          occurred_at: string | null;
          own_amount: number | null;
          owner_amount: number | null;
          owner_id: string | null;
          owner_name: string | null;
          owner_net: number | null;
          owner_refunded: number | null;
          payer_id: string | null;
          payer_name: string | null;
          payer_tax_id: string | null;
          payment_method: string | null;
          property_id: string | null;
          provider_name: string | null;
          reference: string | null;
          refunded_amount: number | null;
          revenue_type: string | null;
          reversed: boolean | null;
          review_flag: string | null;
          service_id: string | null;
          source: string | null;
          source_status: string | null;
          status: string | null;
        };
        Relationships: [];
      };
      finance_refunds_v: {
        Row: {
          amount: number | null;
          created_at: string | null;
          entry_no: number | null;
          id: string | null;
          occurred_at: string | null;
          original_amount: number | null;
          original_id: string | null;
          original_reference: string | null;
          original_source: string | null;
          owner_amount: number | null;
          payer_id: string | null;
          payer_name: string | null;
          payment_method: string | null;
          reason: string | null;
          revenue_type: string | null;
          reversed: boolean | null;
          source: string | null;
          source_status: string | null;
          status: string | null;
        };
        Relationships: [];
      };
      public_listing_profiles: {
        Row: {
          avatar_url: string | null;
          display_name: string | null;
          id: string | null;
          is_verified: boolean | null;
        };
        Insert: {
          avatar_url?: string | null;
          display_name?: string | null;
          id?: string | null;
          is_verified?: boolean | null;
        };
        Update: {
          avatar_url?: string | null;
          display_name?: string | null;
          id?: string | null;
          is_verified?: boolean | null;
        };
        Relationships: [];
      };
      public_organizations: {
        Row: {
          address: string | null;
          brand_name: string | null;
          city: string | null;
          company_type: string | null;
          cover_url: string | null;
          created_at: string | null;
          id: string | null;
          location_lat: number | null;
          location_lng: number | null;
          logo_url: string | null;
          verified_at: string | null;
          website: string | null;
        };
        Insert: {
          address?: string | null;
          brand_name?: string | null;
          city?: string | null;
          company_type?: string | null;
          cover_url?: string | null;
          created_at?: string | null;
          id?: string | null;
          location_lat?: number | null;
          location_lng?: number | null;
          logo_url?: string | null;
          verified_at?: string | null;
          website?: string | null;
        };
        Update: {
          address?: string | null;
          brand_name?: string | null;
          city?: string | null;
          company_type?: string | null;
          cover_url?: string | null;
          created_at?: string | null;
          id?: string | null;
          location_lat?: number | null;
          location_lng?: number | null;
          logo_url?: string | null;
          verified_at?: string | null;
          website?: string | null;
        };
        Relationships: [];
      };
      public_properties: {
        Row: {
          amenities: Json | null;
          area_sqm: number | null;
          bathrooms: number | null;
          cadastral_code: string | null;
          capacity: number | null;
          cleaning_fee: number | null;
          completion_year: number | null;
          construction_image_url: string | null;
          construction_progress_percent: number | null;
          construction_stages: string[] | null;
          construction_status: string | null;
          created_at: string | null;
          currency: string | null;
          description: string | null;
          developer: string | null;
          discount_expires_at: string | null;
          discount_percent: number | null;
          distance_to_slope_m: number | null;
          has_whatsapp: boolean | null;
          hotel_rooms: Json | null;
          hotel_stars: number | null;
          house_rules: Json | null;
          id: string | null;
          is_b2b_partner: boolean | null;
          is_for_sale: boolean | null;
          is_super_vip: boolean | null;
          is_vip: boolean | null;
          listing_number: number | null;
          location: string | null;
          location_lat: number | null;
          location_lng: number | null;
          min_booking_days: number | null;
          numeric_rating: number | null;
          organization_brand_name: string | null;
          organization_company_type: string | null;
          organization_id: string | null;
          organization_logo_url: string | null;
          organization_verified_at: string | null;
          ownership_verified: boolean | null;
          photos: string[] | null;
          price_per_night: number | null;
          profile_avatar_url: string | null;
          profile_display_name: string | null;
          profile_is_verified: boolean | null;
          progress_note: string | null;
          progress_note_updated_at: string | null;
          registration_readiness: string | null;
          renovation_status: string | null;
          roi_percent: number | null;
          roi_percent_max: number | null;
          room_type: string | null;
          rooms: number | null;
          sale_price: number | null;
          sale_price_currency: string | null;
          sale_price_gel: number | null;
          title: string | null;
          type: Database["public"]["Enums"]["property_type"] | null;
          units_reserved: number | null;
          units_sold: number | null;
          units_total: number | null;
          updated_at: string | null;
          views_count: number | null;
          vip_expires_at: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "properties_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "admin_company_plans_v";
            referencedColumns: ["organization_id"];
          },
          {
            foreignKeyName: "properties_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "properties_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "public_organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      public_reviews: {
        Row: {
          comment: string | null;
          created_at: string | null;
          guest_display_name: string | null;
          id: string | null;
          property_id: string | null;
          rating: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "public_properties";
            referencedColumns: ["id"];
          },
        ];
      };
      public_service_menu_items: {
        Row: {
          currency: string | null;
          description: string | null;
          discount_expires_at: string | null;
          discount_percent: number | null;
          has_active_discount: boolean | null;
          id: string | null;
          name: string | null;
          photo_url: string | null;
          price: number | null;
          service_id: string | null;
          sort_order: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "service_menu_items_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "public_services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_menu_items_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      public_services: {
        Row: {
          accommodation: string | null;
          activity_category: string | null;
          activity_type: string | null;
          age_min: string | null;
          avg_check: string | null;
          best_active_menu_item_discount_percent: number | null;
          category: Database["public"]["Enums"]["service_category"] | null;
          coords: Json | null;
          created_at: string | null;
          cuisine_type: string | null;
          currency: string | null;
          description: string | null;
          discount_expires_at: string | null;
          discount_percent: number | null;
          driver_name: string | null;
          duration: string | null;
          employment_schedule: string | null;
          employment_type: string | null;
          equipment: string[] | null;
          experience_required: string | null;
          features: string[] | null;
          good_for: string | null;
          has_active_discount: boolean | null;
          has_delivery: boolean | null;
          has_kids_area: boolean | null;
          has_live_music: boolean | null;
          has_lounge: boolean | null;
          has_whatsapp: boolean | null;
          id: string | null;
          is_new: boolean | null;
          is_super_vip: boolean | null;
          is_vip: boolean | null;
          languages: string[] | null;
          listing_number: number | null;
          location: string | null;
          meals: string | null;
          menu: Json | null;
          menu_url: string | null;
          menu_views_count: number | null;
          operating_hours: string | null;
          ownership_verified: boolean | null;
          photos: string[] | null;
          position: string | null;
          price: number | null;
          price_unit: string | null;
          profile_avatar_url: string | null;
          profile_display_name: string | null;
          profile_is_verified: boolean | null;
          provider_name: string | null;
          rating: number | null;
          requirements: string | null;
          restaurant_type: string | null;
          reviews_count: number | null;
          route: string | null;
          route_pricing: Json | null;
          routes: string[] | null;
          safety_notes: string | null;
          salary_daily: number | null;
          salary_max: number | null;
          salary_min: number | null;
          salary_range: string | null;
          salary_type: string | null;
          schedule: string | null;
          service_field: string | null;
          title: string | null;
          transport_type: string | null;
          updated_at: string | null;
          vehicle_capacity: number | null;
          vehicle_color: string | null;
          vehicle_make: string | null;
          views_count: number | null;
          vip_expires_at: string | null;
          work_schedule: string | null;
        };
        Relationships: [];
      };
      sms_outbound_delivery_v: {
        Row: {
          automation_kind: string | null;
          charged: boolean | null;
          created_at: string | null;
          delivered_at: string | null;
          delivery_state: string | null;
          id: string | null;
          last_report_at: string | null;
          last_report_status: number | null;
          provider_message_id: string | null;
          status: string | null;
          submitted_at: string | null;
        };
        Relationships: [];
      };
      support_question_summary_v: {
        Row: {
          asked: number | null;
          cabinet: string | null;
          intent: string | null;
          locale: string | null;
          rated_down: number | null;
          rated_up: number | null;
          repaired: number | null;
          topic: string | null;
          walkthroughs_offered: number | null;
          week: string | null;
          with_problems: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      _admin_status_check_days: {
        Args: { p_days: number };
        Returns: undefined;
      };
      _admin_status_check_end_date: {
        Args: { p_date: string };
        Returns: undefined;
      };
      _admin_status_day_end: { Args: { p_date: string }; Returns: string };
      _admin_status_day_start: { Args: { p_date: string }; Returns: string };
      _admin_status_local_date: { Args: { p_at: string }; Returns: string };
      _admin_status_local_datetime: { Args: { p_at: string }; Returns: string };
      _admin_status_overlap_seconds: {
        Args: {
          p_a_end: string;
          p_a_start: string;
          p_b_end: string;
          p_b_start: string;
        };
        Returns: number;
      };
      _admin_status_require_admin: {
        Args: { p_admin_id: string };
        Returns: undefined;
      };
      _auto_link_org_sale_listings: {
        Args: { p_org_id: string; p_owner_id: string };
        Returns: number;
      };
      _enqueue_system_sms: {
        Args: { p_kind: string; p_message: string; p_user_id: string };
        Returns: undefined;
      };
      _free_period_grant_listing: {
        Args: { p_kind: string; p_listing: string; p_period: string };
        Returns: string;
      };
      _free_period_grant_membership: {
        Args: { p_period: string; p_user: string };
        Returns: string;
      };
      _free_period_listing_candidates: {
        Args: { p_owner?: string; p_period: string };
        Returns: {
          l_id: string;
          l_kind: string;
          l_owner: string;
        }[];
      };
      _free_period_member_candidates: {
        Args: { p_period: string; p_user?: string };
        Returns: {
          member_id: string;
        }[];
      };
      _notice_text: { Args: { p_text: string }; Returns: string };
      _notify: {
        Args: {
          p_action_url?: string;
          p_dashboard_scope?: string;
          p_message?: string;
          p_title: string;
          p_type: string;
          p_user_id: string;
        };
        Returns: undefined;
      };
      _notify_admins: {
        Args: {
          p_action_url?: string;
          p_exclude_user?: string;
          p_message?: string;
          p_title: string;
          p_type: string;
        };
        Returns: number;
      };
      _notify_ownership_owner: {
        Args: {
          p_message: string;
          p_owner_id: string;
          p_property_id: string;
          p_service_id: string;
          p_title: string;
        };
        Returns: undefined;
      };
      _sms_finance_check_filters: {
        Args: {
          p_category: string;
          p_from: string;
          p_status: string;
          p_to: string;
        };
        Returns: undefined;
      };
      _sms_finance_require_admin: {
        Args: { p_actor: string };
        Returns: undefined;
      };
      _sms_finance_sync_auth_codes: { Args: never; Returns: number };
      _sms_finance_sync_outbound: { Args: { p_id?: string }; Returns: number };
      add_renter_guest_to_blacklist: {
        Args: { p_name: string; p_note?: string; p_phone?: string };
        Returns: Database["public"]["CompositeTypes"]["renter_guest_blacklist_result"];
        SetofOptions: {
          from: "*";
          to: "renter_guest_blacklist_result";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_analytics_ads: {
        Args: { p_from: string; p_to: string };
        Returns: Json;
      };
      admin_analytics_listings: {
        Args: {
          p_city?: string;
          p_country?: string;
          p_device?: string;
          p_from: string;
          p_page_type?: string;
          p_source?: string;
          p_to: string;
        };
        Returns: Json;
      };
      admin_analytics_live: {
        Args: {
          p_city?: string;
          p_country?: string;
          p_device?: string;
          p_minutes?: number;
          p_page_type?: string;
          p_source?: string;
        };
        Returns: Json;
      };
      admin_analytics_smart_match: {
        Args: {
          p_city?: string;
          p_country?: string;
          p_device?: string;
          p_from: string;
          p_page_type?: string;
          p_source?: string;
          p_to: string;
        };
        Returns: Json;
      };
      admin_analytics_traffic: {
        Args: {
          p_city?: string;
          p_country?: string;
          p_device?: string;
          p_from: string;
          p_granularity?: string;
          p_page_type?: string;
          p_source?: string;
          p_to: string;
        };
        Returns: Json;
      };
      admin_banner_analytics: {
        Args: {
          p_creative?: string;
          p_from: string;
          p_placement?: string;
          p_source?: string;
          p_to: string;
        };
        Returns: Json;
      };
      admin_broadcast_email_recipients: {
        Args: { p_user_ids: string[] };
        Returns: {
          email: string;
          outcome: string;
          user_id: string;
        }[];
      };
      admin_change_company_plans: {
        Args: {
          p_action: string;
          p_admin_id: string;
          p_days?: number;
          p_dry_run?: boolean;
          p_end_date?: string;
          p_note?: string;
          p_notify?: boolean;
          p_org_ids: string[];
          p_tier?: string;
        };
        Returns: Json;
      };
      admin_change_listing_promotions: {
        Args: {
          p_action: string;
          p_admin_id: string;
          p_days?: number;
          p_discount_percent?: number;
          p_dry_run?: boolean;
          p_end_date?: string;
          p_note?: string;
          p_notify?: boolean;
          p_targets: Json;
          p_tier?: string;
        };
        Returns: Json;
      };
      admin_change_memberships: {
        Args: {
          p_action: string;
          p_admin_id: string;
          p_days?: number;
          p_dry_run?: boolean;
          p_end_date?: string;
          p_note?: string;
          p_notify?: boolean;
          p_package_id?: string;
          p_refund?: boolean;
          p_refund_amount?: number;
          p_start_date?: string;
          p_subscription_id?: string;
          p_user_ids?: string[];
        };
        Returns: Json;
      };
      admin_client_wallet_stats: { Args: { p_user_id: string }; Returns: Json };
      admin_clients_with_stats: { Args: never; Returns: Json };
      admin_free_period_stats: { Args: { p_admin_id: string }; Returns: Json };
      admin_gift_sms_credits: {
        Args: {
          p_admin_id: string;
          p_credits: number;
          p_note?: string;
          p_user_id: string;
        };
        Returns: number;
      };
      admin_overview_stats: {
        Args: never;
        Returns: {
          active_listings: number;
          average_nightly_price: number;
          bookings_7d: number;
          gross_revenue: number;
          net_revenue: number;
          occupancy_rate_pct: number;
          pending_over_24h: number;
          registered_users: number;
          registered_visitors: number;
          searches_7d: number;
          stays_completed_7d: number;
          total_visits: number;
          unique_visits: number;
          visits_7d: number;
          weekly_visitors: number;
        }[];
      };
      admin_purchases_report: {
        Args: {
          p_from?: string;
          p_page?: number;
          p_search?: string;
          p_service?: string;
          p_to?: string;
        };
        Returns: Json;
      };
      admin_save_user_group: {
        Args: {
          p_admin_id: string;
          p_group_id?: string;
          p_member_ids: string[];
          p_name: string;
          p_note?: string;
          p_payer_id: string;
        };
        Returns: Json;
      };
      admin_sms_finance_ledger: {
        Args: {
          p_category?: string;
          p_from?: string;
          p_limit?: number;
          p_offset?: number;
          p_status?: string;
          p_to?: string;
        };
        Returns: Json;
      };
      admin_sms_finance_purchases: { Args: never; Returns: Json };
      admin_sms_finance_summary: {
        Args: {
          p_category?: string;
          p_from?: string;
          p_status?: string;
          p_to?: string;
        };
        Returns: Json;
      };
      analytics_check_dims: {
        Args: {
          p_city: string;
          p_country: string;
          p_device: string;
          p_page_type: string;
          p_source: string;
        };
        Returns: undefined;
      };
      analytics_check_range: {
        Args: { p_from: string; p_to: string };
        Returns: undefined;
      };
      analytics_listing_kind: {
        Args: { p_is_for_sale: boolean; p_table: string; p_type: string };
        Returns: string;
      };
      analytics_page_type: { Args: { p_path: string }; Returns: string };
      analytics_ping: {
        Args: { p_id: string; p_ms: number; p_visitor_id: string };
        Returns: boolean;
      };
      apply_calendar_availability: {
        Args: { p_action: string; p_dates: string[]; p_property_id: string };
        Returns: {
          changed_dates: string[];
          skipped_booked_dates: string[];
        }[];
      };
      apply_pii_retention: { Args: { p_days?: number }; Returns: Json };
      approve_content_change_request: {
        Args: { p_admin_id: string; p_request_id: string };
        Returns: Json;
      };
      approve_food_discount_request: {
        Args: { p_admin_id: string; p_request_id: string };
        Returns: Json;
      };
      approve_menu_item_discount_request: {
        Args: { p_admin_id: string; p_request_id: string };
        Returns: Json;
      };
      auth_sms_code_reserve: {
        Args: {
          p_hook_id: string;
          p_ip: string;
          p_kind: string;
          p_phone: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      auth_sms_code_settle: {
        Args: { p_id: string; p_provider_message_id: string; p_sent: boolean };
        Returns: undefined;
      };
      cancel_manual_booking: {
        Args: { p_id: string };
        Returns: {
          amount: number | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          check_in: string;
          check_out: string;
          client_list: string | null;
          created_at: string | null;
          deposit_amount: number | null;
          deposit_paid_on: string | null;
          guest_name: string | null;
          guest_phone: string | null;
          guests_count: number | null;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          note: string | null;
          owner_id: string;
          property_id: string;
          renter_guest_id: string | null;
          source: string | null;
          status: string;
          status_before_cancel: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "manual_bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      claim_ownership_documents_for_purge: {
        Args: { p_limit?: number; p_owner_id?: string };
        Returns: {
          id: string;
          storage_path: string;
        }[];
      };
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number };
        Returns: boolean;
      };
      content_review_gate_column_drift: {
        Args: never;
        Returns: {
          column_name: string;
          issue: string;
          target_table: string;
        }[];
      };
      create_booking: {
        Args: {
          p_check_in: string;
          p_check_out: string;
          p_guest_id: string;
          p_guest_message?: string;
          p_guests_count?: number;
          p_marketing_consent?: boolean;
          p_property_id: string;
        };
        Returns: {
          check_in: string;
          check_out: string;
          created_at: string | null;
          currency: string | null;
          guest_id: string;
          guest_message: string | null;
          guests_count: number;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          owner_id: string;
          owner_response: string | null;
          property_id: string;
          status: Database["public"]["Enums"]["booking_status"] | null;
          total_price: number;
          updated_at: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_cleaning_task: {
        Args: {
          p_address?: string;
          p_cleaner_service_id: string;
          p_cleaning_type: string;
          p_notes?: string;
          p_property_id: string;
          p_scheduled_at: string;
        };
        Returns: {
          address: string | null;
          cleaner_id: string | null;
          cleaner_service_id: string | null;
          cleaning_type: string;
          completed_at: string | null;
          created_at: string | null;
          id: string;
          notes: string | null;
          owner_id: string;
          price: number | null;
          price_unit: string | null;
          property_id: string | null;
          scheduled_at: string;
          service_title: string | null;
          started_at: string | null;
          status: string;
        };
        SetofOptions: {
          from: "*";
          to: "cleaning_tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_guest_manual_booking: {
        Args: {
          p_amount?: number;
          p_check_in: string;
          p_check_out: string;
          p_deposit_amount?: number;
          p_deposit_paid_on?: string;
          p_marketing_consent?: boolean;
          p_name: string;
          p_note?: string;
          p_phone?: string;
          p_property_id: string;
        };
        Returns: {
          amount: number | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          check_in: string;
          check_out: string;
          client_list: string | null;
          created_at: string | null;
          deposit_amount: number | null;
          deposit_paid_on: string | null;
          guest_name: string | null;
          guest_phone: string | null;
          guests_count: number | null;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          note: string | null;
          owner_id: string;
          property_id: string;
          renter_guest_id: string | null;
          source: string | null;
          status: string;
          status_before_cancel: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "manual_bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_manual_booking: {
        Args: {
          p_amount?: number;
          p_check_in: string;
          p_check_out: string;
          p_client_list?: string;
          p_deposit_amount?: number;
          p_deposit_paid_on?: string;
          p_guest_name?: string;
          p_guest_phone?: string;
          p_guests_count?: number;
          p_marketing_consent?: boolean;
          p_note?: string;
          p_property_id: string;
          p_renter_guest_id?: string;
          p_source?: string;
          p_status?: string;
        };
        Returns: {
          amount: number | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          check_in: string;
          check_out: string;
          client_list: string | null;
          created_at: string | null;
          deposit_amount: number | null;
          deposit_paid_on: string | null;
          guest_name: string | null;
          guest_phone: string | null;
          guests_count: number | null;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          note: string | null;
          owner_id: string;
          property_id: string;
          renter_guest_id: string | null;
          source: string | null;
          status: string;
          status_before_cancel: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "manual_bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_organization: {
        Args: {
          p_address?: string;
          p_brand_name: string;
          p_city?: string;
          p_company_type: string;
          p_cover_url?: string;
          p_identification_code: string;
          p_lat?: number;
          p_legal_name: string;
          p_lng?: number;
          p_logo_url?: string;
          p_org_type: string;
          p_phone?: string;
          p_website?: string;
        };
        Returns: string;
      };
      dashboard_layout_data: { Args: never; Returns: Json };
      dashboard_scope_for_listing: {
        Args: {
          p_owner_id: string;
          p_property_id: string;
          p_service_id: string;
        };
        Returns: string;
      };
      dashboard_scope_for_path: { Args: { p_path: string }; Returns: string };
      delete_listing: {
        Args: {
          p_actor_id: string;
          p_dry_run?: boolean;
          p_id: string;
          p_kind: string;
        };
        Returns: Json;
      };
      discard_ownership_document: {
        Args: { p_document_id: string; p_owner_id: string };
        Returns: boolean;
      };
      email_claim_batch: {
        Args: {
          p_claim_token: string;
          p_limit: number;
          p_shared_limit?: number;
        };
        Returns: {
          action_url: string;
          attempts: number;
          body: string;
          dashboard_scope: string;
          id: string;
          notification_type: string;
          subject: string;
          to_email: string;
        }[];
      };
      email_marketing_claim: {
        Args: { p_claim_token: string; p_limit: number };
        Returns: {
          attempts: number;
          display_name: string;
          email: string;
          subscribed: boolean;
          user_id: string;
        }[];
      };
      email_notification_priority: {
        Args: { p_type: string };
        Returns: number;
      };
      email_notification_types: { Args: never; Returns: string[] };
      email_user_ids_for_address: {
        Args: { p_email: string };
        Returns: string[];
      };
      ensure_renter_guest: {
        Args: {
          p_name: string;
          p_owner_id: string;
          p_phone?: string;
          p_profile_id?: string;
        };
        Returns: string;
      };
      expire_media_upload_intents: { Args: never; Returns: number };
      finance_cancel_invoice: {
        Args: { p_invoice_id: string; p_reason: string };
        Returns: undefined;
      };
      finance_check_invoice_room: {
        Args: { p_amount: number; p_invoice_id: string };
        Returns: undefined;
      };
      finance_contract_snapshot: { Args: never; Returns: Json };
      finance_intent_revenue_type: {
        Args: { p_resume: Json };
        Returns: string;
      };
      finance_invoice_totals: {
        Args: { p_invoice_id: string };
        Returns: {
          paid: number;
          refunded: number;
        }[];
      };
      finance_issue_invoice: {
        Args: { p_invoice_id: string };
        Returns: string;
      };
      finance_mark_invoice_sent: {
        Args: { p_invoice_id: string; p_to: string };
        Returns: undefined;
      };
      finance_monthly_totals: {
        Args: { p_from_month: string; p_to_month: string };
        Returns: {
          adjustments: number;
          month: string;
          net: number;
          other_income: number;
          owner_share: number;
          platform_revenue: number;
          received: number;
          refunds: number;
          taxable: number;
        }[];
      };
      finance_owner_payables: {
        Args: never;
        Returns: {
          collected: number;
          last_activity: string;
          outstanding: number;
          owner_id: string;
          owner_name: string;
          paid_out: number;
          refunded: number;
        }[];
      };
      finance_package_revenue_type: {
        Args: { p_category: string; p_code: string };
        Returns: string;
      };
      finance_record_sms_purchase: {
        Args: {
          p_actor: string;
          p_amount: number;
          p_comment?: string;
          p_date: string;
          p_invoice_ref?: string;
          p_payment_method?: string;
          p_units: number;
        };
        Returns: Json;
      };
      finance_set_sms_low_balance: {
        Args: { p_actor: string; p_units: number };
        Returns: Json;
      };
      finance_tax_year: {
        Args: { p_year: number };
        Returns: {
          adjustments: number;
          cumulative_taxable: number;
          estimated_tax: number;
          month: string;
          net: number;
          other_income: number;
          owner_share: number;
          platform_revenue: number;
          rate: number;
          received: number;
          refunds: number;
          taxable: number;
        }[];
      };
      finance_transaction_revenue_type: {
        Args: {
          p_reference_id: string;
          p_type: Database["public"]["Enums"]["transaction_type"];
        };
        Returns: string;
      };
      finance_try_uuid: { Args: { p_value: string }; Returns: string };
      finance_vat_window: {
        Args: { p_as_of: string };
        Returns: {
          rate: number;
          registered: boolean;
          threshold: number;
          turnover: number;
          window_end: string;
          window_start: string;
        }[];
      };
      finance_void_sms_purchase: {
        Args: { p_actor: string; p_id: string; p_reason: string };
        Returns: Json;
      };
      finance_wallet_reconciliation: {
        Args: never;
        Returns: {
          balances_total: number;
          card_credits: number;
          difference: number;
          ledger_total: number;
          mismatched_wallets: number;
          other_credits: number;
        }[];
      };
      finance_wallet_usage: {
        Args: { p_from: string; p_to: string };
        Returns: {
          net: number;
          purchase_count: number;
          purchases: number;
          refunds: number;
          revenue_type: string;
        }[];
      };
      free_period_apply: {
        Args: { p_limit?: number; p_period: string };
        Returns: Json;
      };
      free_period_apply_all: { Args: { p_limit?: number }; Returns: Json };
      get_cleaner_renter_counts: {
        Args: never;
        Returns: {
          cleaner_id: string;
          renters_served: number;
        }[];
      };
      get_cleaning_task_contact: {
        Args: { p_task_id: string };
        Returns: {
          phone: string;
          whatsapp: string;
        }[];
      };
      get_my_cleaning_task_cleaner_details: {
        Args: never;
        Returns: {
          cleaner_avatar_url: string;
          cleaner_name: string;
          phone: string;
          task_id: string;
          whatsapp: string;
        }[];
      };
      get_my_cleaning_task_owner_details: {
        Args: never;
        Returns: {
          owner_avatar_url: string;
          owner_name: string;
          phone: string;
          property_area_sqm: number;
          property_bathrooms: number;
          property_id: string;
          property_is_active: boolean;
          property_is_for_sale: boolean;
          property_lat: number;
          property_lng: number;
          property_location: string;
          property_rooms: number;
          property_title: string;
          property_type: string;
          task_id: string;
          whatsapp: string;
        }[];
      };
      get_platform_cleaners: {
        Args: never;
        Returns: {
          avatar_url: string;
          cleaner_id: string;
          is_online: boolean;
          location: string;
          name: string;
          photo: string;
          price: number;
          price_unit: string;
          service_id: string;
        }[];
      };
      global_search: {
        Args: { entity_types?: string[]; q: string; result_limit?: number };
        Returns: {
          entity_id: string;
          entity_type: string;
          payload: Json;
          photo: string;
          sim: number;
          slug: string;
          snippet: string;
          title: string;
        }[];
      };
      hotel_rooms_valid: { Args: { p: Json }; Returns: boolean };
      increment_ad_metric: {
        Args: { p_ad_id: string; p_event: string };
        Returns: undefined;
      };
      increment_service_menu_views: {
        Args: { p_service_id: string };
        Returns: undefined;
      };
      increment_service_views: {
        Args: { p_service_id: string };
        Returns: undefined;
      };
      increment_views: { Args: { prop_id: string }; Returns: undefined };
      is_admin_user: { Args: never; Returns: boolean };
      is_approved_org_member: { Args: { p_org_id: string }; Returns: boolean };
      is_foreign_phone: { Args: { p: string }; Returns: boolean };
      issue_manual_booking_sms_consent: {
        Args: {
          p_consent_version: string;
          p_manual_booking_id: string;
          p_owner_id: string;
          p_phone_snapshot: string;
          p_token_hash: string;
        };
        Returns: {
          accepted_at: string | null;
          consent_version: string;
          created_at: string;
          declined_at: string | null;
          id: string;
          manual_booking_id: string;
          owner_id: string;
          phone_snapshot: string | null;
          revoked_at: string | null;
          status: string;
          token_hash: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "manual_booking_sms_consents";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      jsonb_string_array_valid: { Args: { p: Json }; Returns: boolean };
      keepz_apply_payment_status: {
        Args: {
          p_payment_id: string;
          p_provider_status: string;
          p_transaction_id?: string;
        };
        Returns: Json;
      };
      keepz_begin_refund: {
        Args: {
          p_admin_id: string;
          p_amount: number;
          p_payment_id: string;
          p_reason?: string;
        };
        Returns: Json;
      };
      keepz_open_payment: {
        Args: {
          p_amount: number;
          p_payment_id: string;
          p_resume?: Json;
          p_return_path: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      keepz_resolve_refund: {
        Args: {
          p_actor_id?: string;
          p_error?: string;
          p_outcome: string;
          p_provider_status?: string;
          p_refund_id: string;
        };
        Returns: Json;
      };
      keepz_update_refund: {
        Args: {
          p_error?: string;
          p_provider_status?: string;
          p_refund_id: string;
          p_status: string;
        };
        Returns: Json;
      };
      listing_analytics: {
        Args: { p_days?: number; p_listing_id: string; p_listing_type: string };
        Returns: Json;
      };
      manual_review_token_details: { Args: { p_token: string }; Returns: Json };
      manual_sms_consent_cover: {
        Args: { p_owner_id: string; p_phone: string };
        Returns: number;
      };
      manual_sms_consent_inherit: {
        Args: { p_booking_id: string; p_owner_id: string };
        Returns: boolean;
      };
      manual_sms_consent_reconcile: {
        Args: { p_owner_id: string; p_phone: string };
        Returns: number;
      };
      normalize_ge_phone: { Args: { p: string }; Returns: string };
      owner_dashboard_stats: {
        Args: {
          p_from?: string;
          p_listing_ids?: string[];
          p_organization_id?: string;
          p_scope: string;
          p_to?: string;
        };
        Returns: {
          calls: number;
          favorites_total: number;
          menu_views_total: number;
          revenue: number;
          spent: number;
          views_total: number;
        }[];
      };
      ownership_contract_snapshot: { Args: never; Returns: Json };
      photos_are_storage_urls: { Args: { p: string[] }; Returns: boolean };
      platform_revenue: {
        Args: { p_since?: string; p_until?: string };
        Returns: {
          gross: number;
          net: number;
        }[];
      };
      public_listing_owner: {
        Args: { p_id: string; p_kind: string };
        Returns: string;
      };
      public_owner_listing_ids: {
        Args: { p_owner: string };
        Returns: {
          id: string;
          kind: string;
        }[];
      };
      purchase_company_subscription: {
        Args: { p_org_id: string; p_tier: string; p_user_id: string };
        Returns: Json;
      };
      purchase_package: {
        Args: {
          p_discount_percent?: number;
          p_package_id: string;
          p_property_id?: string;
          p_quantity?: number;
          p_service_id?: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      purchase_renter_membership: {
        Args: {
          p_fb_profile_url?: string;
          p_package_id: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      purchase_vip: {
        Args: {
          p_days?: number;
          p_property_id?: string;
          p_purchase_type: string;
          p_service_id?: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      record_banner_event: {
        Args: { p_event: string; p_id: string; p_source: string };
        Returns: boolean;
      };
      record_banner_events: { Args: { p_events: Json }; Returns: number };
      record_contact_event: {
        Args: {
          p_channel: string;
          p_owner_id: string;
          p_property_id: string;
          p_service_id: string;
          p_visitor_id: string;
        };
        Returns: string;
      };
      record_listing_view: {
        Args: {
          p_client_ip: string;
          p_listing_id: string;
          p_listing_type: string;
        };
        Returns: undefined;
      };
      release_booking_calendar: {
        Args: { p_booking_id: string };
        Returns: number;
      };
      renter_membership_plans: {
        Args: never;
        Returns: {
          amount_gel: number;
          code: string;
          id: string;
          label: string;
          name: string;
          price_tier: string;
          season: string;
          sort_order: number;
          window_end: string;
          window_start: string;
        }[];
      };
      renter_membership_season_window: {
        Args: {
          p_at: string;
          p_end_day: number;
          p_end_month: number;
          p_start_day: number;
          p_start_month: number;
        };
        Returns: {
          window_end: string;
          window_start: string;
        }[];
      };
      request_manual_booking_sms_consent: {
        Args: {
          p_consent_version: string;
          p_manual_booking_id: string;
          p_message: string;
          p_owner_id: string;
          p_token_hash: string;
        };
        Returns: Json;
      };
      request_organization_membership: {
        Args: { p_org_id: string };
        Returns: string;
      };
      respond_manual_booking_sms_consent: {
        Args: { p_action: string; p_token_hash: string };
        Returns: Json;
      };
      respond_manual_booking_sms_consent_as_guest: {
        Args: { p_action: string; p_token_hash: string };
        Returns: Json;
      };
      respond_membership_request: {
        Args: { p_action: string; p_member_id: string };
        Returns: undefined;
      };
      restore_manual_booking: {
        Args: { p_id: string };
        Returns: {
          amount: number | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          check_in: string;
          check_out: string;
          client_list: string | null;
          created_at: string | null;
          deposit_amount: number | null;
          deposit_paid_on: string | null;
          guest_name: string | null;
          guest_phone: string | null;
          guests_count: number | null;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          note: string | null;
          owner_id: string;
          property_id: string;
          renter_guest_id: string | null;
          source: string | null;
          status: string;
          status_before_cancel: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "manual_bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      review_ownership_verification: {
        Args: {
          p_action: string;
          p_admin_id: string;
          p_note?: string;
          p_verification_id: string;
        };
        Returns: Json;
      };
      review_renter_membership: {
        Args: {
          p_action: string;
          p_admin_id: string;
          p_note?: string;
          p_subscription_id: string;
        };
        Returns: Json;
      };
      schema_contract_snapshot: { Args: never; Returns: Json };
      search_blocked_property_ids: {
        Args: { p_from: string; p_to: string };
        Returns: string[];
      };
      security_posture_snapshot: { Args: never; Returns: Json };
      self_service_activate_menu_item_discount: {
        Args: {
          p_actor_id: string;
          p_discount_percent: number;
          p_menu_item_id: string;
          p_package_id: string;
          p_quantity?: number;
        };
        Returns: Json;
      };
      self_service_create_menu_item: {
        Args: {
          p_actor_id: string;
          p_description: string;
          p_name: string;
          p_photo_url?: string;
          p_price: number;
          p_service_id: string;
        };
        Returns: Json;
      };
      self_service_delete_menu_item: {
        Args: { p_actor_id: string; p_menu_item_id: string };
        Returns: Json;
      };
      self_service_publish_property_progress: {
        Args: {
          p_actor_id: string;
          p_note?: string;
          p_photos?: string[];
          p_property_id: string;
          p_stages: string[];
          p_status?: string;
          p_update_date?: string;
          p_video_url?: string;
        };
        Returns: Json;
      };
      self_service_record_consent: {
        Args: { p_actor_id: string; p_values: Json };
        Returns: Json;
      };
      self_service_reorder_menu_items: {
        Args: {
          p_actor_id: string;
          p_ordered_ids: string[];
          p_service_id: string;
        };
        Returns: Json;
      };
      self_service_set_cleaner_working_hours: {
        Args: {
          p_actor_id: string;
          p_is_24_7: boolean;
          p_service_id: string;
          p_working_hours: string;
        };
        Returns: Json;
      };
      self_service_update_menu_item: {
        Args: {
          p_actor_id: string;
          p_description: string;
          p_is_available: boolean;
          p_menu_item_id: string;
          p_name: string;
          p_photo_url: string;
          p_price: number;
        };
        Returns: Json;
      };
      self_service_update_profile: {
        Args: { p_actor_id: string; p_values: Json };
        Returns: Json;
      };
      seller_dashboard_stats: {
        Args: {
          p_from: string;
          p_organization_id?: string;
          p_property_ids?: string[];
          p_to: string;
        };
        Returns: {
          contact_reach: number;
          favorites: number;
          new_interest: number;
          new_leads: number;
          sms_views: number;
          sold: number;
          views_total: number;
        }[];
      };
      settle_payment: {
        Args: {
          p_approved: boolean;
          p_card_brand?: string;
          p_card_last4?: string;
          p_error?: string;
          p_payment_id: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      smart_match_actionable_count: { Args: never; Returns: number };
      sms_audience_count: {
        Args: {
          p_audience: Database["public"]["Enums"]["sms_broadcast_audience"];
          p_sender_id: string;
        };
        Returns: number;
      };
      sms_billing_units: { Args: { p_text: string }; Returns: number };
      sms_cancel_ineligible_automation: { Args: never; Returns: number };
      sms_cancel_ineligible_price_drop: { Args: never; Returns: number };
      sms_cancel_queued_automation: {
        Args: { p_kind: string; p_reason?: string; p_sender_id: string };
        Returns: number;
      };
      sms_cancel_resolved_cleaner_calls: { Args: never; Returns: number };
      sms_canonical_ge_phone: { Args: { p: string }; Returns: string };
      sms_check_in_first_send_date: { Args: { p_ts: string }; Returns: string };
      sms_check_in_started: {
        Args: { p_check_in: string; p_check_in_time: string; p_now: string };
        Returns: boolean;
      };
      sms_check_in_window_open: { Args: { p_now: string }; Returns: boolean };
      sms_claim_dispatch_batch: {
        Args: { p_claim_token: string; p_limit?: number };
        Returns: {
          id: string;
          message: string;
          recipient_phone: string;
        }[];
      };
      sms_consume_credit: {
        Args: { p_sender_id: string; p_sms_id: string };
        Returns: undefined;
      };
      sms_consume_credits_bulk: {
        Args: { p_sender_id: string; p_sms_ids: string[] };
        Returns: number;
      };
      sms_create_manual_review_token: {
        Args: { p_manual_booking_id: string; p_owner_id: string };
        Returns: string;
      };
      sms_dispatch_batch: {
        Args: { p_limit?: number };
        Returns: {
          id: string;
          message: string;
          recipient_phone: string;
        }[];
      };
      sms_enqueue_automation: {
        Args: {
          p_booking_id?: string;
          p_kind: string;
          p_manual_booking_id?: string;
          p_message: string;
          p_recipient_id: string;
          p_recipient_phone: string;
          p_sender_id: string;
        };
        Returns: string;
      };
      sms_expire_stale_automation: { Args: never; Returns: number };
      sms_fail_in_doubt_sends: { Args: never; Returns: number };
      sms_finance_active_purchases: {
        Args: never;
        Returns: {
          amount_gel: number;
          id: string;
          lot_start: number;
          purchase_no: number;
          purchased_on: string;
          unit_cost: number;
          units: number;
        }[];
      };
      sms_finance_category: {
        Args: { p_kind: string; p_notification_type: string; p_source: string };
        Returns: string;
      };
      sms_finance_check_balance: { Args: never; Returns: Json };
      sms_finance_costed: {
        Args: never;
        Returns: {
          cost: number;
          ledger_id: string;
          revenue: number;
          unpriced_units: number;
        }[];
      };
      sms_finance_hourly: { Args: never; Returns: Json };
      sms_finance_outbound_status: {
        Args: { p_delivered_at: string; p_status: string };
        Returns: string;
      };
      sms_finance_sync: { Args: never; Returns: number };
      sms_issue_optout_token: {
        Args: {
          p_manual_booking_id: string;
          p_owner_id: string;
          p_token_hash: string;
        };
        Returns: boolean;
      };
      sms_mark_claim_failed: {
        Args: {
          p_claim_token: string;
          p_provider_response?: Json;
          p_sms_id: string;
        };
        Returns: undefined;
      };
      sms_mark_claim_sent: {
        Args: {
          p_claim_token: string;
          p_provider_response?: Json;
          p_sms_id: string;
        };
        Returns: Json;
      };
      sms_mark_claim_submitted: {
        Args: {
          p_claim_token: string;
          p_provider_message_id: string;
          p_provider_response?: Json;
          p_sms_id: string;
        };
        Returns: undefined;
      };
      sms_mark_failed: {
        Args: { p_provider_response?: Json; p_sms_id: string };
        Returns: undefined;
      };
      sms_mark_provider_delivered: {
        Args: { p_provider_message_id: string; p_provider_response?: Json };
        Returns: Json;
      };
      sms_mark_provider_undelivered: {
        Args: { p_provider_message_id: string; p_provider_response?: Json };
        Returns: Json;
      };
      sms_mark_send_started: {
        Args: { p_claim_token: string; p_sms_id: string };
        Returns: boolean;
      };
      sms_mark_sent: {
        Args: { p_provider_response?: Json; p_sms_id: string };
        Returns: Json;
      };
      sms_marketing_gate_open: { Args: { p_gate: string }; Returns: boolean };
      sms_materialize_due_price_drop_events: {
        Args: {
          p_allowed_payers?: string[];
          p_limit?: number;
          p_site_url: string;
        };
        Returns: Json;
      };
      sms_notification_types: { Args: never; Returns: string[] };
      sms_optout_by_token: { Args: { p_token_hash: string }; Returns: Json };
      sms_optout_token_details: {
        Args: { p_token_hash: string };
        Returns: Json;
      };
      sms_patch_automation_rules: {
        Args: { p_patch: Json; p_sender_id: string };
        Returns: {
          check_in_reminder_enabled: boolean;
          check_in_reminder_hours_before: number;
          created_at: string;
          review_request_enabled: boolean;
          review_request_hours_after: number;
          updated_at: string;
          user_id: string;
          win_back_days_after: number;
          win_back_discount_period: string | null;
          win_back_discount_value: string | null;
          win_back_enabled: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "sms_automation_rules";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      sms_record_provider_report: {
        Args: { p_provider_message_id: string; p_report_status: number };
        Returns: undefined;
      };
      sms_release_dispatch_claim: {
        Args: { p_claim_token: string; p_sms_id: string };
        Returns: undefined;
      };
      sms_send_broadcast: {
        Args: {
          p_audience: Database["public"]["Enums"]["sms_broadcast_audience"];
          p_message: string;
          p_sender_id: string;
        };
        Returns: Json;
      };
      sms_set_automation_rules: {
        Args: {
          p_check_in_enabled: boolean;
          p_discount_period: string;
          p_discount_value: string;
          p_review_enabled: boolean;
          p_sender_id: string;
          p_win_back_enabled: boolean;
        };
        Returns: {
          check_in_reminder_enabled: boolean;
          check_in_reminder_hours_before: number;
          created_at: string;
          review_request_enabled: boolean;
          review_request_hours_after: number;
          updated_at: string;
          user_id: string;
          win_back_days_after: number;
          win_back_discount_period: string | null;
          win_back_discount_value: string | null;
          win_back_enabled: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "sms_automation_rules";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      sms_set_price_drop_rule: {
        Args: { p_enabled: boolean; p_owner_id: string; p_property_id: string };
        Returns: {
          created_at: string;
          enabled: boolean;
          owner_id: string;
          property_id: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "sale_price_alert_rules";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      submit_food_discount_request: {
        Args: {
          p_discount_percent: number;
          p_package_id: string;
          p_quantity?: number;
          p_requester_id: string;
          p_service_id: string;
        };
        Returns: Json;
      };
      submit_manual_booking_review: {
        Args: { p_comment?: string; p_rating: number; p_token: string };
        Returns: string;
      };
      submit_menu_item_discount_request: {
        Args: {
          p_discount_percent: number;
          p_menu_item_id: string;
          p_package_id: string;
          p_quantity?: number;
          p_requester_id: string;
        };
        Returns: Json;
      };
      submit_ownership_verifications: {
        Args: {
          p_identity_document_id: string;
          p_items: Json;
          p_owner_id: string;
        };
        Returns: Json;
      };
      topup_balance: {
        Args: {
          p_amount: number;
          p_dashboard_scope?: string;
          p_description?: string;
          p_reference_id?: string;
          p_user_id: string;
        };
        Returns: number;
      };
      transition_cleaning_task: {
        Args: { p_status: string; p_task_id: string };
        Returns: {
          address: string | null;
          cleaner_id: string | null;
          cleaner_service_id: string | null;
          cleaning_type: string;
          completed_at: string | null;
          created_at: string | null;
          id: string;
          notes: string | null;
          owner_id: string;
          price: number | null;
          price_unit: string | null;
          property_id: string | null;
          scheduled_at: string;
          service_title: string | null;
          started_at: string | null;
          status: string;
        };
        SetofOptions: {
          from: "*";
          to: "cleaning_tasks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_manual_booking: {
        Args: {
          p_amount?: number;
          p_check_in: string;
          p_check_out: string;
          p_client_list?: string;
          p_deposit_amount?: number;
          p_deposit_paid_on?: string;
          p_guest_name?: string;
          p_guest_phone?: string;
          p_guests_count?: number;
          p_id: string;
          p_marketing_consent?: boolean;
          p_note?: string;
          p_renter_guest_id?: string;
          p_source?: string;
          p_status?: string;
        };
        Returns: {
          amount: number | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          check_in: string;
          check_out: string;
          client_list: string | null;
          created_at: string | null;
          deposit_amount: number | null;
          deposit_paid_on: string | null;
          guest_name: string | null;
          guest_phone: string | null;
          guests_count: number | null;
          id: string;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          note: string | null;
          owner_id: string;
          property_id: string;
          renter_guest_id: string | null;
          source: string | null;
          status: string;
          status_before_cancel: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "manual_bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      booking_status: "pending" | "confirmed" | "cancelled" | "completed";
      calendar_status: "available" | "booked" | "blocked";
      contact_channel: "call" | "whatsapp";
      landing_banner_kind: "info" | "promo" | "sticky_news";
      lead_priority: "low" | "medium" | "high";
      lead_source:
        "smart_match" | "direct" | "call" | "walk_in" | "referral" | "other";
      lead_stage: "new" | "contacted" | "shown" | "negotiating" | "closed";
      listing_status: "active" | "blocked" | "pending" | "draft";
      property_type:
        | "apartment"
        | "cottage"
        | "hotel"
        | "studio"
        | "villa"
        | "land"
        | "flat"
        | "house";
      service_category:
        | "transport"
        | "cleaning"
        | "food"
        | "entertainment"
        | "employment"
        | "handyman";
      sms_broadcast_audience:
        | "renter_past_guests"
        | "renter_upcoming_guests"
        | "renter_all_contacts"
        | "food_recent_customers"
        | "food_all_contacts"
        | "service_recent_clients"
        | "service_all_contacts"
        | "seller_active_leads"
        | "seller_new_leads";
      sms_broadcast_status:
        | "pending"
        | "partial_approved"
        | "approved"
        | "rejected"
        | "sent"
        | "failed";
      sms_outbound_status:
        "pending" | "approved" | "submitted" | "rejected" | "sent" | "failed";
      transaction_type:
        | "topup"
        | "vip_boost"
        | "super_vip"
        | "sms_package"
        | "discount_badge"
        | "withdrawal"
        | "commission"
        | "sms_send"
        | "membership_refund"
        | "card_refund";
      user_role:
        | "guest"
        | "renter"
        | "seller"
        | "cleaner"
        | "food"
        | "entertainment"
        | "transport"
        | "employment"
        | "handyman"
        | "admin";
      verification_status: "pending" | "approved" | "rejected";
    };
    CompositeTypes: {
      renter_guest_blacklist_result: {
        guest: Database["public"]["Tables"]["renter_guests"]["Row"] | null;
        was_already_blacklisted: boolean | null;
      };
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      booking_status: ["pending", "confirmed", "cancelled", "completed"],
      calendar_status: ["available", "booked", "blocked"],
      contact_channel: ["call", "whatsapp"],
      landing_banner_kind: ["info", "promo", "sticky_news"],
      lead_priority: ["low", "medium", "high"],
      lead_source: [
        "smart_match",
        "direct",
        "call",
        "walk_in",
        "referral",
        "other",
      ],
      lead_stage: ["new", "contacted", "shown", "negotiating", "closed"],
      listing_status: ["active", "blocked", "pending", "draft"],
      property_type: [
        "apartment",
        "cottage",
        "hotel",
        "studio",
        "villa",
        "land",
        "flat",
        "house",
      ],
      service_category: [
        "transport",
        "cleaning",
        "food",
        "entertainment",
        "employment",
        "handyman",
      ],
      sms_broadcast_audience: [
        "renter_past_guests",
        "renter_upcoming_guests",
        "renter_all_contacts",
        "food_recent_customers",
        "food_all_contacts",
        "service_recent_clients",
        "service_all_contacts",
        "seller_active_leads",
        "seller_new_leads",
      ],
      sms_broadcast_status: [
        "pending",
        "partial_approved",
        "approved",
        "rejected",
        "sent",
        "failed",
      ],
      sms_outbound_status: [
        "pending",
        "approved",
        "submitted",
        "rejected",
        "sent",
        "failed",
      ],
      transaction_type: [
        "topup",
        "vip_boost",
        "super_vip",
        "sms_package",
        "discount_badge",
        "withdrawal",
        "commission",
        "sms_send",
        "membership_refund",
        "card_refund",
      ],
      user_role: [
        "guest",
        "renter",
        "seller",
        "cleaner",
        "food",
        "entertainment",
        "transport",
        "employment",
        "handyman",
        "admin",
      ],
      verification_status: ["pending", "approved", "rejected"],
    },
  },
} as const;
