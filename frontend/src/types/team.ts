export interface TeamMember {
  id: string;
  name: string;
  role: string;
  department: string;
  details: string;
  image_url?: string | null;
  position: number;
  is_active: boolean;
}
