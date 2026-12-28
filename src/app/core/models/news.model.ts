// MODEL — defines the shape of news data

export interface NewsLinkedCompound {
  id: number;
  name_ar: string | null;
  name_en: string | null;
  main_image: string | null;
}

export interface NewsLinkedDeveloper {
  id: number;
  name_ar: string | null;
  name_en: string | null;
  logo: string | null;
}

export interface News {
  id: number;
  title: string;           // computed fallback from API
  title_ar: string | null;
  title_en: string | null;
  content: string;         // computed fallback from API
  content_ar: string | null;
  content_en: string | null;
  media: string[];
  is_active: boolean;
  published_at: string;
  published_by: string;
  compound_id: number | null;
  developer_id: number | null;
  compound?: NewsLinkedCompound | null;
  developer?: NewsLinkedDeveloper | null;
  created_at: string;
  updated_at: string;
}

export interface CreateNewsDto {
  title_ar: string | null;
  title_en: string | null;
  content_ar: string | null;
  content_en: string | null;
  media: string[];
  is_active: boolean;
  published_at: string;
  published_by: string;
  compound_id: number | null;
  developer_id: number | null;
}

export interface NewsResponse {
  success: boolean;
  data: News[];
}
